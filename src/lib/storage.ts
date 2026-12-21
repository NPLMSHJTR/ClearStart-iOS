import { BUILTIN_RULES, DNS_PRESETS } from '../data/rules';
import type { BlockingRule, DnsConfig, SnapshotPayload } from '../types';
import { generateUuidV4 } from './compilers';

const STORAGE_KEYS = {
  enabledIds: 'clearstart.enabledRuleIds.v1',
  customRules: 'clearstart.customRules.v1',
  dnsConfig: 'clearstart.dnsConfig.v1',
  theme: 'clearstart.theme.v1',
} as const;

export function getDefaultEnabledIds(): string[] {
  return BUILTIN_RULES.filter((r) => r.defaultEnabled).map((r) => r.id);
}

export function getDefaultDnsConfig(): DnsConfig {
  const preset = DNS_PRESETS[0];
  return {
    presetId: preset.id,
    protocol: preset.protocol,
    displayName: '净启 ClearStart · 加密 DNS',
    organization: 'ClearStart',
    serverUrl: preset.serverUrl ?? 'https://dns.adguard-dns.com/dns-query',
    serverName: preset.serverName ?? 'dns.adguard-dns.com',
    serverAddressesText: preset.addresses.join(', '),
    blockCellularBypass: true,
    rootUuid: generateUuidV4(),
    payloadUuid: generateUuidV4(),
  };
}

export function loadEnabledIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.enabledIds);
    if (!raw) return getDefaultEnabledIds();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
      return parsed;
    }
    return getDefaultEnabledIds();
  } catch {
    return getDefaultEnabledIds();
  }
}

export function saveEnabledIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.enabledIds, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

export function loadCustomRules(): BlockingRule[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.customRules);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (r) =>
          r &&
          typeof r.id === 'string' &&
          typeof r.name === 'string' &&
          typeof r.pattern === 'string'
      );
    }
    return [];
  } catch {
    return [];
  }
}

export function saveCustomRules(rules: BlockingRule[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.customRules, JSON.stringify(rules));
  } catch {
    // ignore storage quota errors
  }
}

export function loadDnsConfig(): DnsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.dnsConfig);
    if (!raw) return getDefaultDnsConfig();
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.protocol === 'string') {
      return { ...getDefaultDnsConfig(), ...parsed };
    }
    return getDefaultDnsConfig();
  } catch {
    return getDefaultDnsConfig();
  }
}

export function saveDnsConfig(config: DnsConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.dnsConfig, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.theme);
    if (raw === 'dark' || raw === 'light') return raw;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function parseSnapshotJson(text: string): { ok: true; data: SnapshotPayload } | { ok: false; error: string } {
  try {
    const obj = JSON.parse(text);
    if (!obj || obj.format !== 'clearstart-snapshot') {
      return { ok: false, error: '不是有效的净启 ClearStart 配置快照文件。' };
    }
    if (!Array.isArray(obj.enabledRuleIds) || !Array.isArray(obj.customRules)) {
      return { ok: false, error: '快照缺少必要的规则列表字段。' };
    }
    return {
      ok: true,
      data: {
        format: 'clearstart-snapshot',
        version: typeof obj.version === 'number' ? obj.version : 1,
        exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
        enabledRuleIds: obj.enabledRuleIds.filter((x: unknown) => typeof x === 'string'),
        customRules: obj.customRules.filter(
          (r: BlockingRule) => r && typeof r.id === 'string' && typeof r.pattern === 'string'
        ),
        dnsConfig: { ...getDefaultDnsConfig(), ...(obj.dnsConfig || {}) },
      },
    };
  } catch {
    return { ok: false, error: 'JSON 解析失败，请确认文件未被修改或损坏。' };
  }
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
