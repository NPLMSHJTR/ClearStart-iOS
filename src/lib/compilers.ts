import type { BlockingRule, DnsConfig, ExportTarget } from '../types';

export interface ExportTargetMeta {
  id: ExportTarget;
  label: string;
  extension: string;
  filename: string;
  mimeType: string;
  summary: string;
  powerNote: string;
  requiresMitm: boolean;
}

export const EXPORT_TARGETS: ExportTargetMeta[] = [
  {
    id: 'mobileconfig',
    label: 'iOS 原生 DNS 描述文件',
    extension: '.mobileconfig',
    filename: 'clearstart-ios-dns.mobileconfig',
    mimeType: 'application/x-apple-aspen-config',
    summary: 'iOS 14+ 系统原生加密 DNS，无需安装代理软件，直接从解析层拦截广告域名。',
    powerNote: '0 常驻后台 · 极低耗电',
    requiresMitm: false,
  },
  {
    id: 'surge',
    label: 'Surge 模块',
    extension: '.sgmodule',
    filename: 'clearstart-surge.sgmodule',
    mimeType: 'text/plain;charset=utf-8',
    summary: '支持 DNS 拦截 + URL 重写空字典 (`reject-dict`) + MITM 域名合并。',
    powerNote: '仅在匹配规则时处理',
    requiresMitm: true,
  },
  {
    id: 'loon',
    label: 'Loon 插件',
    extension: '.plugin',
    filename: 'clearstart-loon.plugin',
    mimeType: 'text/plain;charset=utf-8',
    summary: '标准 Loon 插件格式，开箱支持 `reject-dict` 与正则防白屏阻断。',
    powerNote: '无重型 JS 引擎开销',
    requiresMitm: true,
  },
  {
    id: 'qx',
    label: 'Quantumult X 重写',
    extension: '.snippet',
    filename: 'clearstart-qx.snippet',
    mimeType: 'text/plain;charset=utf-8',
    summary: '可直接作为圈 X 本地重写或分流片段导入，兼容 `url reject-dict`。',
    powerNote: '轻量正则匹配',
    requiresMitm: true,
  },
  {
    id: 'shadowrocket',
    label: 'Shadowrocket 模块',
    extension: '.sgmodule',
    filename: 'clearstart-shadowrocket.sgmodule',
    mimeType: 'text/plain;charset=utf-8',
    summary: '适配小火箭模块化导入，支持系统级分流与重写规则。',
    powerNote: '低内存 · 随代理按需启用',
    requiresMitm: true,
  },
  {
    id: 'egern',
    label: 'Egern YAML 模块',
    extension: '.yaml',
    filename: 'clearstart-egern.yaml',
    mimeType: 'application/yaml;charset=utf-8',
    summary: '适配 Egern 的 YAML 模块结构，清晰分离域名规则、重写与 MITM。',
    powerNote: '原生 Rust 内核低占用',
    requiresMitm: true,
  },
  {
    id: 'stash',
    label: 'Stash 覆写',
    extension: '.stoverride',
    filename: 'clearstart-stash.stoverride',
    mimeType: 'application/yaml;charset=utf-8',
    summary: '兼容 Stash（Clash 内核）的覆写文件，含规则与 HTTP 重写声明。',
    powerNote: '按域名触发，零空闲耗电',
    requiresMitm: true,
  },
  {
    id: 'safari',
    label: 'Safari 内容拦截规则',
    extension: '.json',
    filename: 'clearstart-safari-blocker.json',
    mimeType: 'application/json;charset=utf-8',
    summary: 'Apple 官方 Safari Content Blocker JSON，编译后由 WebKit 原生执行。',
    powerNote: '0 后台 · 编译级极速渲染',
    requiresMitm: false,
  },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeYamlString(str: string): string {
  return JSON.stringify(str);
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().toUpperCase();
  }
  return 'XXXXXXXX-XXXX-4XXX-YXXX-XXXXXXXXXXXX'.replace(/[XY]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'X' ? r : (r & 0x3) | 0x8;
    return v.toString(16).toUpperCase();
  });
}

export function getActiveMitmHosts(rules: BlockingRule[]): string[] {
  const hosts = new Set<string>();
  for (const r of rules) {
    if (r.requiresMitm && r.mitmHost) {
      hosts.add(r.mitmHost.trim());
    }
  }
  return Array.from(hosts);
}

function getDnsRules(rules: BlockingRule[]): BlockingRule[] {
  return rules.filter((r) => r.matchType === 'domain' || r.matchType === 'domain_suffix');
}

function getRewriteRules(rules: BlockingRule[]): BlockingRule[] {
  return rules.filter((r) => r.layer === 'rewrite' && r.matchType === 'regex');
}

function getSafariRules(rules: BlockingRule[]): BlockingRule[] {
  return rules.filter((r) => r.layer === 'safari' || r.matchType === 'domain' || r.matchType === 'domain_suffix');
}

function mapSurgeAction(action: BlockingRule['action']): string {
  switch (action) {
    case 'reject-dict':
      return 'reject-dict';
    case 'reject-200':
      return 'reject-200';
    case 'reject-img':
      return 'reject-img';
    default:
      return 'reject';
  }
}

function mapQxAction(action: BlockingRule['action']): string {
  switch (action) {
    case 'reject-dict':
      return 'url reject-dict';
    case 'reject-200':
      return 'url reject-200';
    case 'reject-img':
      return 'url reject-img';
    default:
      return 'url reject';
  }
}

function compileMobileConfig(rules: BlockingRule[], dnsConfig: DnsConfig): string {
  const addresses = dnsConfig.serverAddressesText
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const protocolSpecificLines =
    dnsConfig.protocol === 'HTTPS'
      ? `                <key>DNSProtocol</key>\n                <string>HTTPS</string>\n                <key>ServerURL</key>\n                <string>${escapeXml(dnsConfig.serverUrl.trim())}</string>`
      : `                <key>DNSProtocol</key>\n                <string>TLS</string>\n                <key>ServerName</key>\n                <string>${escapeXml(dnsConfig.serverName.trim())}</string>`;

  const addressBlock =
    addresses.length > 0
      ? `\n                <key>ServerAddresses</key>\n                <array>\n${addresses
          .map((addr) => `                    <string>${escapeXml(addr)}</string>`)
          .join('\n')}\n                </array>`
      : '';

  const onDemandBlock = dnsConfig.blockCellularBypass
    ? `\n            <key>OnDemandRules</key>\n            <array>\n                <dict>\n                    <key>Action</key>\n                    <string>Connect</string>\n                    <key>InterfaceTypeMatch</key>\n                    <string>WiFi</string>\n                </dict>\n                <dict>\n                    <key>Action</key>\n                    <string>Connect</string>\n                    <key>InterfaceTypeMatch</key>\n                    <string>Cellular</string>\n                </dict>\n            </array>`
    : '';

  const dnsRules = getDnsRules(rules);
  const commentDomains = dnsRules
    .slice(0, 40)
    .map((r) => `  - ${r.matchType === 'domain_suffix' ? '*.' : ''}${r.pattern} (${r.appLabel})`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<!--
  净启 ClearStart · iOS 原生加密 DNS 描述文件
  当前已勾选 ${dnsRules.length} 条域名层阻断规则。
  说明：iOS 系统描述文件本身不包含本地域名列表，而是将解析交由上方指定的过滤型 DoH/DoT 服务器完成（0 常驻后台、极低耗电）。
  若使用 NextDNS 或自建 AdGuard Home，可将下列域名加入其拦截清单：
${commentDomains || '  （暂无启用的 DNS 域名规则）'}
-->
<plist version="1.0">
<dict>
    <key>PayloadContent</key>
    <array>
        <dict>
            <key>DNSSettings</key>
            <dict>
${protocolSpecificLines}${addressBlock}
            </dict>${onDemandBlock}
            <key>PayloadDescription</key>
            <string>通过 iOS 原生加密 DNS 从源头拦截开屏广告与跳转域名（零后台、极低耗电）。</string>
            <key>PayloadDisplayName</key>
            <string>${escapeXml(dnsConfig.displayName)}</string>
            <key>PayloadIdentifier</key>
            <string>app.clearstart.dnsSettings.managed.${escapeXml(dnsConfig.payloadUuid.toLowerCase())}</string>
            <key>PayloadType</key>
            <string>com.apple.dnsSettings.managed</string>
            <key>PayloadUUID</key>
            <string>${escapeXml(dnsConfig.payloadUuid)}</string>
            <key>PayloadVersion</key>
            <integer>1</integer>
        </dict>
    </array>
    <key>PayloadDescription</key>
    <string>净启 ClearStart 加密 DNS 去广告配置。安装后前往 设置 → 通用 → VPN 与设备管理 → DNS 启用。</string>
    <key>PayloadDisplayName</key>
    <string>${escapeXml(dnsConfig.displayName)}</string>
    <key>PayloadIdentifier</key>
    <string>app.clearstart.profile.${escapeXml(dnsConfig.rootUuid.toLowerCase())}</string>
    <key>PayloadOrganization</key>
    <string>${escapeXml(dnsConfig.organization)}</string>
    <key>PayloadRemovalDisallowed</key>
    <false/>
    <key>PayloadType</key>
    <string>Configuration</string>
    <key>PayloadUUID</key>
    <string>${escapeXml(dnsConfig.rootUuid)}</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
</dict>
</plist>`;
}

function compileSurge(rules: BlockingRule[], clientName = 'Surge'): string {
  const dnsRules = getDnsRules(rules);
  const rewriteRules = getRewriteRules(rules);
  const mitmHosts = getActiveMitmHosts(rules);

  const ruleLines = dnsRules.map((r) => {
    const type = r.matchType === 'domain_suffix' ? 'DOMAIN-SUFFIX' : 'DOMAIN';
    return `${type},${r.pattern},REJECT`;
  });

  const rewriteLines = rewriteRules.map(
    (r) => `${r.pattern} - ${mapSurgeAction(r.action)}`
  );

  const sections = [
    `#!name=净启 ClearStart · ${clientName} 源头去开屏`,
    `#!desc=在 DNS 与 HTTPS 请求层直接制止开屏与摇一摇跳转广告加载（共 ${dnsRules.length + rewriteRules.length} 条规则，无常驻 JS 脚本）。`,
    `#!system=ios`,
    '',
    '[Rule]',
    ...(ruleLines.length > 0 ? ruleLines : ['# 当前未启用 DNS 层域名规则']),
    '',
    '[URL Rewrite]',
    ...(rewriteLines.length > 0 ? rewriteLines : ['# 当前未启用 HTTP 重写规则']),
  ];

  if (mitmHosts.length > 0) {
    sections.push('', '[MITM]', `hostname = %APPEND% ${mitmHosts.join(', ')}`);
  }

  return sections.join('\n');
}

function compileLoon(rules: BlockingRule[]): string {
  const dnsRules = getDnsRules(rules);
  const rewriteRules = getRewriteRules(rules);
  const mitmHosts = getActiveMitmHosts(rules);

  const ruleLines = dnsRules.map((r) => {
    const type = r.matchType === 'domain_suffix' ? 'DOMAIN-SUFFIX' : 'DOMAIN';
    return `${type},${r.pattern},REJECT`;
  });

  const rewriteLines = rewriteRules.map(
    (r) => `${r.pattern} ${mapSurgeAction(r.action)}`
  );

  const sections = [
    `#!name = 净启 ClearStart · Loon 源头去开屏`,
    `#!desc = 直接阻断开屏与跳转广告请求，使用空字典响应防白屏（共 ${dnsRules.length + rewriteRules.length} 条规则）。`,
    `#!author = ClearStart`,
    `#!system = iOS`,
    '',
    '[Rule]',
    ...(ruleLines.length > 0 ? ruleLines : ['# 当前未启用 DNS 层域名规则']),
    '',
    '[Rewrite]',
    ...(rewriteLines.length > 0 ? rewriteLines : ['# 当前未启用 HTTP 重写规则']),
  ];

  if (mitmHosts.length > 0) {
    sections.push('', '[MITM]', `hostname = ${mitmHosts.join(', ')}`);
  }

  return sections.join('\n');
}

function compileQx(rules: BlockingRule[]): string {
  const dnsRules = getDnsRules(rules);
  const rewriteRules = getRewriteRules(rules);
  const mitmHosts = getActiveMitmHosts(rules);

  const hostLines = dnsRules.map((r) => {
    const type = r.matchType === 'domain_suffix' ? 'host-suffix' : 'host';
    return `${type}, ${r.pattern}, reject`;
  });

  const rewriteLines = rewriteRules.map(
    (r) => `${r.pattern} ${mapQxAction(r.action)}`
  );

  const sections = [
    `# 净启 ClearStart · Quantumult X 源头去开屏配置`,
    `# 共 ${dnsRules.length} 条域名分流 + ${rewriteRules.length} 条重写阻断`,
    '',
    '[filter_local]',
    ...(hostLines.length > 0 ? hostLines : ['# 当前未启用 DNS 层域名规则']),
    '',
    '[rewrite_local]',
    ...(rewriteLines.length > 0 ? rewriteLines : ['# 当前未启用 HTTP 重写规则']),
  ];

  if (mitmHosts.length > 0) {
    sections.push('', '[mitm]', `hostname = ${mitmHosts.join(', ')}`);
  }

  return sections.join('\n');
}

function compileEgern(rules: BlockingRule[]): string {
  const dnsRules = getDnsRules(rules);
  const rewriteRules = getRewriteRules(rules);
  const mitmHosts = getActiveMitmHosts(rules);

  const lines = [
    `name: 净启 ClearStart 源头去开屏`,
    `description: 零点击源头阻断开屏与跳转广告（共 ${dnsRules.length + rewriteRules.length} 条规则）`,
    `domain_rules:`,
  ];

  if (dnsRules.length > 0) {
    for (const r of dnsRules) {
      if (r.matchType === 'domain_suffix') {
        lines.push(`  - match: ${escapeYamlString(r.pattern)}`);
        lines.push(`    type: suffix`);
        lines.push(`    policy: REJECT`);
      } else {
        lines.push(`  - match: ${escapeYamlString(r.pattern)}`);
        lines.push(`    type: exact`);
        lines.push(`    policy: REJECT`);
      }
    }
  } else {
    lines.push('  []');
  }

  lines.push('', 'url_rewrite:');
  if (rewriteRules.length > 0) {
    for (const r of rewriteRules) {
      lines.push(`  - match: ${escapeYamlString(r.pattern)}`);
      lines.push(`    status_code: ${r.action === 'reject-dict' || r.action === 'reject-200' ? 200 : 403}`);
      if (r.action === 'reject-dict') {
        lines.push(`    body: "{}"`);
        lines.push(`    headers:`);
        lines.push(`      Content-Type: application/json`);
      }
    }
  } else {
    lines.push('  []');
  }

  if (mitmHosts.length > 0) {
    lines.push('', 'mitm:', '  enabled: true', '  hostnames:');
    for (const h of mitmHosts) {
      lines.push(`    - ${escapeYamlString(h)}`);
    }
  }

  return lines.join('\n');
}

function compileStash(rules: BlockingRule[]): string {
  const dnsRules = getDnsRules(rules);
  const rewriteRules = getRewriteRules(rules);
  const mitmHosts = getActiveMitmHosts(rules);

  const lines = [
    `name: 净启 ClearStart 源头去开屏`,
    `desc: 源头阻断开屏与跳转广告，无需常驻脚本（共 ${dnsRules.length + rewriteRules.length} 条规则）`,
    `rules:`,
  ];

  if (dnsRules.length > 0) {
    for (const r of dnsRules) {
      const prefix = r.matchType === 'domain_suffix' ? 'DOMAIN-SUFFIX' : 'DOMAIN';
      lines.push(`  - ${prefix},${r.pattern},REJECT`);
    }
  } else {
    lines.push('  []');
  }

  lines.push('', 'http:', '  rewrite:');
  if (rewriteRules.length > 0) {
    for (const r of rewriteRules) {
      lines.push(`    - ${escapeYamlString(`${r.pattern} - ${mapSurgeAction(r.action)}`)}`);
    }
  } else {
    lines.push('    []');
  }

  if (mitmHosts.length > 0) {
    lines.push('  mitm:');
    for (const h of mitmHosts) {
      lines.push(`    - ${escapeYamlString(h)}`);
    }
  }

  return lines.join('\n');
}

function compileSafari(rules: BlockingRule[]): string {
  const candidates = getSafariRules(rules);
  const entries: Array<{
    trigger: Record<string, string>;
    action: Record<string, string>;
  }> = [];

  for (const r of candidates) {
    if (r.matchType === 'css') {
      entries.push({
        trigger: {
          'url-filter': '.*',
        },
        action: {
          type: 'css-display-none',
          selector: r.pattern,
        },
      });
    } else if (r.matchType === 'domain' || r.matchType === 'domain_suffix') {
      const escaped = r.pattern.replace(/\./g, '\\.');
      const filter =
        r.matchType === 'domain_suffix'
          ? `^https?://([^/]+\\.)?${escaped}/`
          : `^https?://${escaped}/`;
      entries.push({
        trigger: {
          'url-filter': filter,
        },
        action: {
          type: 'block',
        },
      });
    } else if (r.matchType === 'regex' && r.layer === 'safari') {
      entries.push({
        trigger: {
          'url-filter': r.pattern,
        },
        action: {
          type: 'block',
        },
      });
    }
  }

  return JSON.stringify(entries, null, 2);
}

export function compileConfig(
  target: ExportTarget,
  enabledRules: BlockingRule[],
  dnsConfig: DnsConfig
): string {
  switch (target) {
    case 'mobileconfig':
      return compileMobileConfig(enabledRules, dnsConfig);
    case 'surge':
      return compileSurge(enabledRules, 'Surge');
    case 'loon':
      return compileLoon(enabledRules);
    case 'qx':
      return compileQx(enabledRules);
    case 'shadowrocket':
      return compileSurge(enabledRules, 'Shadowrocket');
    case 'egern':
      return compileEgern(enabledRules);
    case 'stash':
      return compileStash(enabledRules);
    case 'safari':
      return compileSafari(enabledRules);
  }
}

export function formatBytes(byteLength: number): string {
  if (byteLength < 1024) {
    return `${byteLength} B`;
  }
  return `${(byteLength / 1024).toFixed(1)} KB`;
}

export function getUtf8ByteSize(content: string): number {
  return new TextEncoder().encode(content).length;
}
