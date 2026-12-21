export type RuleCategory = 'sdk' | 'app' | 'redirect' | 'safari';

export type BlockingLayer = 'dns' | 'rewrite' | 'safari';

export type MatchType = 'domain' | 'domain_suffix' | 'regex' | 'css';

export type BlockAction = 'reject' | 'reject-dict' | 'reject-200' | 'reject-img' | 'css-hide';

export type RiskLevel = 'low' | 'medium' | 'high';

export type ExportTarget =
  | 'mobileconfig'
  | 'surge'
  | 'loon'
  | 'qx'
  | 'shadowrocket'
  | 'egern'
  | 'stash'
  | 'safari';

export type AppView = 'overview' | 'rules' | 'test' | 'export' | 'guide';

export type DnsProtocol = 'HTTPS' | 'TLS';

export interface BlockingRule {
  id: string;
  name: string;
  category: RuleCategory;
  layer: BlockingLayer;
  matchType: MatchType;
  pattern: string;
  action: BlockAction;
  mitmHost?: string;
  requiresMitm: boolean;
  appLabel: string;
  risk: RiskLevel;
  note: string;
  defaultEnabled: boolean;
  isCustom?: boolean;
}

export interface DnsPreset {
  id: string;
  name: string;
  protocol: DnsProtocol;
  serverUrl?: string;
  serverName?: string;
  addresses: string[];
  description: string;
}

export interface DnsConfig {
  presetId: string;
  protocol: DnsProtocol;
  displayName: string;
  organization: string;
  serverUrl: string;
  serverName: string;
  serverAddressesText: string;
  blockCellularBypass: boolean;
  rootUuid: string;
  payloadUuid: string;
}

export interface MatchResult {
  input: string;
  normalizedHost: string;
  isUrl: boolean;
  matched: boolean;
  matchedRules: BlockingRule[];
  primaryRule: BlockingRule | null;
  effectiveLayer: BlockingLayer | null;
  simulatedResponse: string;
  explanation: string;
}

export interface TestSample {
  id: string;
  label: string;
  appName: string;
  category: RuleCategory;
  url: string;
  unblockedDurationMs: number;
  unblockedOutcome: string;
  blockedOutcome: string;
  adCreativeLabel: string;
  targetScreenLabel: string;
}

export interface SnapshotPayload {
  format: 'clearstart-snapshot';
  version: number;
  exportedAt: string;
  enabledRuleIds: string[];
  customRules: BlockingRule[];
  dnsConfig: DnsConfig;
}
