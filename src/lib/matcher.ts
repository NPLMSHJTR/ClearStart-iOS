import type { BlockingRule, MatchResult } from '../types';

function extractHost(rawInput: string): { host: string; isUrl: boolean; fullUrl: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { host: '', isUrl: false, fullUrl: '' };
  }

  const hasProtocol = /^https?:\/\//i.test(trimmed);
  try {
    const parsed = new URL(hasProtocol ? trimmed : `https://${trimmed}`);
    return {
      host: parsed.hostname.toLowerCase(),
      isUrl: hasProtocol || trimmed.includes('/'),
      fullUrl: hasProtocol ? trimmed : `https://${trimmed}`,
    };
  } catch {
    const hostGuess = trimmed.split('/')[0].toLowerCase();
    return { host: hostGuess, isUrl: trimmed.includes('/'), fullUrl: trimmed };
  }
}

function doesRuleMatch(rule: BlockingRule, host: string, fullUrl: string): boolean {
  if (!host && !fullUrl) return false;

  if (rule.matchType === 'domain') {
    return host === rule.pattern.toLowerCase();
  }
  if (rule.matchType === 'domain_suffix') {
    const suffix = rule.pattern.toLowerCase();
    return host === suffix || host.endsWith(`.${suffix}`);
  }
  if (rule.matchType === 'regex') {
    try {
      const re = new RegExp(rule.pattern, 'i');
      return re.test(fullUrl) || re.test(host);
    } catch {
      return false;
    }
  }
  return false;
}

function describeAction(rule: BlockingRule): string {
  switch (rule.action) {
    case 'reject-dict':
      return 'HTTP 200 · 返回空 JSON 字典 {}（防止 App 白屏超时）';
    case 'reject-200':
      return 'HTTP 200 · 返回空白响应体，立即结束请求';
    case 'reject-img':
      return 'HTTP 200 · 返回 1×1 透明像素图，无闪烁';
    case 'css-hide':
      return 'Safari WebKit · 渲染前应用 display: none 隐藏';
    default:
      return rule.layer === 'dns'
        ? 'DNS NXDOMAIN · 域名解析直接失败，连接未建立'
        : 'REJECT · 直接中止该 HTTP/HTTPS 请求';
  }
}

export function matchRequestAgainstRules(
  rawInput: string,
  enabledRules: BlockingRule[]
): MatchResult {
  const { host, isUrl, fullUrl } = extractHost(rawInput);

  if (!host && !fullUrl) {
    return {
      input: rawInput,
      normalizedHost: '',
      isUrl: false,
      matched: false,
      matchedRules: [],
      primaryRule: null,
      effectiveLayer: null,
      simulatedResponse: '请输入域名或完整请求地址',
      explanation: '等待输入要检测的广告域名、开屏接口 URL 或跳转链接。',
    };
  }

  const matchedRules = enabledRules.filter((rule) => doesRuleMatch(rule, host, fullUrl));

  // Prioritize DNS > rewrite > safari so we report the earliest blocking layer
  const layerOrder: Record<BlockingRule['layer'], number> = {
    dns: 0,
    rewrite: 1,
    safari: 2,
  };
  matchedRules.sort((a, b) => layerOrder[a.layer] - layerOrder[b.layer]);

  if (matchedRules.length === 0) {
    return {
      input: rawInput,
      normalizedHost: host,
      isUrl,
      matched: false,
      matchedRules: [],
      primaryRule: null,
      effectiveLayer: null,
      simulatedResponse: '放行 · 未命中已启用规则',
      explanation:
        '当前启用的规则集中没有匹配该目标。如果确认它是开屏或跳转接口，可前往「规则」页面检查对应预设是否已启用，或将其添加为自定义规则。',
    };
  }

  const primary = matchedRules[0];
  const explanation =
    primary.layer === 'dns'
      ? `请求在离开设备前的 DNS 解析阶段即被拦下，无需建立 TLS 连接，也没有任何广告素材流量和倒计时渲染。`
      : primary.layer === 'rewrite'
        ? `域名与主业务共用，DNS 不宜直接封禁；代理重写层命中精准路径规则后直接返回空响应，App 判断本次无广告并瞬间直达首页。`
        : `Safari 内容拦截器在下载解析阶段阻止了该资源，避免浏览器插入开屏遮罩与强跳横幅。`;

  return {
    input: rawInput,
    normalizedHost: host,
    isUrl,
    matched: true,
    matchedRules,
    primaryRule: primary,
    effectiveLayer: primary.layer,
    simulatedResponse: describeAction(primary),
    explanation,
  };
}
