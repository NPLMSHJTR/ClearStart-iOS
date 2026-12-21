import { useMemo, useRef, useState } from 'react';
import { Copy, Check, Download, RefreshCw, Upload, FileJson } from 'lucide-react';
import { DNS_PRESETS } from '../data/rules';
import {
  compileConfig,
  EXPORT_TARGETS,
  formatBytes,
  generateUuidV4,
  getActiveMitmHosts,
  getUtf8ByteSize,
} from '../lib/compilers';
import { parseSnapshotJson, triggerFileDownload } from '../lib/storage';
import type { BlockingRule, DnsConfig, DnsProtocol, ExportTarget, SnapshotPayload } from '../types';

interface ExportViewProps {
  enabledRules: BlockingRule[];
  allEnabledIds: string[];
  customRules: BlockingRule[];
  dnsConfig: DnsConfig;
  onUpdateDnsConfig: (next: DnsConfig) => void;
  onImportSnapshot: (snapshot: SnapshotPayload) => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const INSTALL_STEPS: Record<ExportTarget, string[]> = {
  mobileconfig: [
    '在 iPhone Safari 中点击上方“下载配置文件”，系统提示允许下载描述文件时点“允许”。',
    '打开系统「设置」→ 顶部会出现「已下载描述文件」（或前往 通用 → VPN 与设备管理）。',
    '点击「净启 ClearStart · 加密 DNS」→ 右上角“安装”并输入锁屏密码确认。',
    '前往「设置 → 通用 → VPN 与设备管理 → DNS」，确认当前已勾选此描述文件（0 常驻后台、极低耗电）。',
  ],
  surge: [
    '下载 clearstart-surge.sgmodule 并保存到 iCloud Drive 或“文件”App。',
    '打开 Surge → 「模块」→ 点击“从文件导入”或添加本地模块。',
    '在 Surge 首页开启「HTTPS 解密 (MITM)」并确保已在 iOS「设置 → 通用 → 关于本机 → 证书信任设置」中信任根证书。',
    '划掉需要去开屏的 App 并重新启动 1–2 次，清掉本地残留的旧开屏缓存即可生效。',
  ],
  loon: [
    '下载 clearstart-loon.plugin 到手机本地“文件”App。',
    '打开 Loon → 「配置」→ 「插件」→ 点击右上角导入本地插件。',
    '确认开启 Loon 的「MitM」开关并信任自签根证书（模块内仅包含精准的开屏宿主域名）。',
    '重启目标 App 后即可看到请求直接返回空字典，无闪屏直达首页。',
  ],
  qx: [
    '复制上方生成的配置内容，或下载 clearstart-qx.snippet 文件。',
    '打开 Quantumult X → 「重写」→ 「引用」/「资源解析」导入该片段，并将域名分流段添加到本地分流。',
    '在 Quantumult X 中确认开启「MitM」并生成且信任证书。',
    '重新打开目标 App 清理旧缓存，后续冷启动不再拉取开屏物料。',
  ],
  shadowrocket: [
    '下载 clearstart-shadowrocket.sgmodule 并通过系统“共享”选择用 Shadowrocket 打开。',
    '在「配置」→「模块」中启用「净启 ClearStart · Shadowrocket 源头去开屏」。',
    '进入「配置」→ 点击当前配置后的信息图标 → 开启「HTTPS 解密」并信任证书。',
    '划掉目标 App 后台重开一次即可直接进入主页。',
  ],
  egern: [
    '下载 clearstart-egern.yaml 到“文件”App。',
    '打开 Egern → 「工具」→ 「模块」→ 选择导入本地 YAML 模块。',
    '确认开启 Egern 的 MITM 开关并完成证书信任。',
    '重启目标 App 即可生效，模块内已自动设置 200 空字典响应。',
  ],
  stash: [
    '下载 clearstart-stash.stoverride 文件。',
    '打开 Stash → 「覆写」→ 导入本地覆写文件并启用。',
    '在 Stash 中开启 MitM 功能并信任生成的根证书。',
    '冷启动目标 App 1–2 次后即无开屏加载。',
  ],
  safari: [
    '下载 clearstart-safari-blocker.json（符合 Apple Safari Content Blocker 标准语法）。',
    '可将其导入任何支持自定义规则列表的 Safari 拦截扩展（如 AdGuard for Safari / 1Blocker / Vinegar 等或 Xcode 自签扩展工程）。',
    '前往 iOS「设置 → App → Safari 浏览器 → 扩展」启用对应拦截器。',
    '刷新网页即可直接消除“打开 App”浮层、全屏弹窗与第三方广告 SDK 脚本。',
  ],
};

export function ExportView({
  enabledRules,
  allEnabledIds,
  customRules,
  dnsConfig,
  onUpdateDnsConfig,
  onImportSnapshot,
  onNotify,
}: ExportViewProps) {
  const [target, setTarget] = useState<ExportTarget>('mobileconfig');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const targetMeta = useMemo(
    () => EXPORT_TARGETS.find((t) => t.id === target) ?? EXPORT_TARGETS[0],
    [target]
  );

  const compiledText = useMemo(
    () => compileConfig(target, enabledRules, dnsConfig),
    [target, enabledRules, dnsConfig]
  );

  const byteSize = useMemo(() => getUtf8ByteSize(compiledText), [compiledText]);
  const lineCount = useMemo(() => compiledText.split('\n').length, [compiledText]);
  const mitmHosts = useMemo(() => getActiveMitmHosts(enabledRules), [enabledRules]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(compiledText);
      setCopied(true);
      onNotify(`已复制 ${targetMeta.label} 内容`, 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('复制失败，请长按或手动选中代码区域复制', 'error');
    }
  };

  const handleDownload = () => {
    triggerFileDownload(targetMeta.filename, compiledText, targetMeta.mimeType);
    onNotify(`已开始下载 ${targetMeta.filename}`, 'success');
  };

  const handleSelectDnsPreset = (presetId: string) => {
    const preset = DNS_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onUpdateDnsConfig({
      ...dnsConfig,
      presetId: preset.id,
      protocol: preset.protocol,
      serverUrl: preset.serverUrl ?? dnsConfig.serverUrl,
      serverName: preset.serverName ?? dnsConfig.serverName,
      serverAddressesText: preset.addresses.join(', '),
    });
  };

  const handleRegenerateUuids = () => {
    onUpdateDnsConfig({
      ...dnsConfig,
      rootUuid: generateUuidV4(),
      payloadUuid: generateUuidV4(),
    });
    onNotify('已生成新的描述文件 UUID', 'info');
  };

  const handleExportSnapshot = () => {
    const payload: SnapshotPayload = {
      format: 'clearstart-snapshot',
      version: 1,
      exportedAt: new Date().toISOString(),
      enabledRuleIds: allEnabledIds,
      customRules,
      dnsConfig,
    };
    const json = JSON.stringify(payload, null, 2);
    triggerFileDownload('clearstart-snapshot.json', json, 'application/json;charset=utf-8');
    onNotify('已导出规则快照 clearstart-snapshot.json', 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = parseSnapshotJson(content);
      if (result.ok) {
        onImportSnapshot(result.data);
      } else {
        onNotify(result.error, 'error');
      }
    };
    reader.onerror = () => {
      onNotify('读取快照文件失败，请重试。', 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-[22px] md:text-[24px] font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB]">
            配置导出与真机部署
          </h2>
          <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            基于你当前启用的 {enabledRules.length} 条规则实时编译生成，不含任何占位符或虚假脚本。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportSnapshot}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[12px] font-medium text-[#374151] dark:text-[#D1D5DB] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 shrink-0" />
            <span>备份快照</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[12px] font-medium text-[#374151] dark:text-[#D1D5DB] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>导入快照</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </div>

      {/* Format Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {EXPORT_TARGETS.map((item) => {
          const isActive = item.id === target;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTarget(item.id)}
              className={`text-left px-3.5 py-3 rounded-xl border transition-colors cursor-pointer space-y-0.5 ${
                isActive
                  ? 'border-[#0F62FE] bg-[#0F62FE]/5 dark:bg-[#0F62FE]/15'
                  : 'border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:border-[#9CA3AF]'
              }`}
            >
              <div
                className={`text-[13px] font-semibold truncate ${
                  isActive
                    ? 'text-[#0F62FE] dark:text-[#60A5FA]'
                    : 'text-[#111827] dark:text-[#F3F4F6]'
                }`}
              >
                {item.label}
              </div>
              <div className="text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                {item.extension}
              </div>
            </button>
          );
        })}
      </div>

      {/* DNS Config Panel when mobileconfig is selected */}
      {target === 'mobileconfig' && (
        <section className="p-5 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                iOS 加密 DNS 描述文件参数
              </h3>
              <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
                iOS 系统描述文件将域名解析托管至过滤型 DoH / DoT 上游，实现零常驻后台的域名拦截。
              </p>
            </div>
            <button
              type="button"
              onClick={handleRegenerateUuids}
              className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D1D5DB] dark:border-[#374151] text-[12px] font-medium text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>刷新 UUID</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-[12px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                预设加密 DNS 服务商
              </span>
              <select
                value={dnsConfig.presetId}
                onChange={(e) => handleSelectDnsPreset(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6]"
              >
                {DNS_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[12px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                加密协议
              </span>
              <select
                value={dnsConfig.protocol}
                onChange={(e) =>
                  onUpdateDnsConfig({ ...dnsConfig, protocol: e.target.value as DnsProtocol })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6]"
              >
                <option value="HTTPS">DNS-over-HTTPS (DoH · 端口 443)</option>
                <option value="TLS">DNS-over-TLS (DoT · 端口 853)</option>
              </select>
            </label>

            {dnsConfig.protocol === 'HTTPS' ? (
              <label className="block space-y-1.5 md:col-span-2">
                <span className="text-[12px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                  ServerURL（RFC 8484 DoH 端点）
                </span>
                <input
                  type="text"
                  value={dnsConfig.serverUrl}
                  onChange={(e) =>
                    onUpdateDnsConfig({ ...dnsConfig, serverUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#0B0F19] font-mono text-[13px] text-[#111827] dark:text-[#F3F4F6]"
                />
              </label>
            ) : (
              <label className="block space-y-1.5 md:col-span-2">
                <span className="text-[12px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                  ServerName（TLS 证书验证主机名）
                </span>
                <input
                  type="text"
                  value={dnsConfig.serverName}
                  onChange={(e) =>
                    onUpdateDnsConfig({ ...dnsConfig, serverName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#0B0F19] font-mono text-[13px] text-[#111827] dark:text-[#F3F4F6]"
                />
              </label>
            )}

            <label className="block space-y-1.5 md:col-span-2">
              <span className="text-[12px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                引导 IP 地址（ServerAddresses，逗号分隔，可选但推荐）
              </span>
              <input
                type="text"
                value={dnsConfig.serverAddressesText}
                onChange={(e) =>
                  onUpdateDnsConfig({ ...dnsConfig, serverAddressesText: e.target.value })
                }
                placeholder="94.140.14.14, 94.140.15.15"
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#0B0F19] font-mono text-[13px] text-[#111827] dark:text-[#F3F4F6]"
              />
            </label>
          </div>

          <label className="inline-flex items-center gap-2.5 text-[13px] text-[#374151] dark:text-[#D1D5DB] cursor-pointer">
            <input
              type="checkbox"
              checked={dnsConfig.blockCellularBypass}
              onChange={(e) =>
                onUpdateDnsConfig({ ...dnsConfig, blockCellularBypass: e.target.checked })
              }
              className="w-4 h-4 accent-[#0F62FE] rounded"
            />
            <span>同时在 Wi-Fi 与蜂窝移动网络下强制生效（写入 OnDemandRules）</span>
          </label>
        </section>
      )}

      {/* Compiled Output Card */}
      <section className="rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#1F2937] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
              <span>{targetMeta.filename}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="font-mono tabular-nums">{formatBytes(byteSize)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{lineCount} 行</span>
              <span aria-hidden="true">·</span>
              <span>{targetMeta.powerNote}</span>
              {targetMeta.requiresMitm && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    MITM {mitmHosts.length} 个域名
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6] transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? '已复制' : '复制配置'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F62FE] hover:bg-[#004EEB] text-white text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下载文件</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 bg-[#F9FAFB] dark:bg-[#182032] border-b border-[#E5E7EB] dark:border-[#1F2937] text-[12px] text-[#4B5563] dark:text-[#9CA3AF]">
          {targetMeta.summary}
        </div>

        <pre className="p-5 max-h-[380px] overflow-auto clean-scroll bg-[#F8FAFC] dark:bg-[#0B0F19] text-[12px] leading-[1.65] font-mono text-[#1E293B] dark:text-[#E2E8F0]">
          <code>{compiledText}</code>
        </pre>
      </section>

      {/* Deployment Steps */}
      <section className="p-5 md:p-6 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] space-y-3">
        <h3 className="text-[16px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
          iOS 真机导入步骤（{targetMeta.label}）
        </h3>
        <ol className="space-y-2.5 text-[13px] leading-relaxed text-[#4B5563] dark:text-[#D1D5DB]">
          {INSTALL_STEPS[target].map((step, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span className="font-mono text-[12px] font-semibold text-[#0F62FE] dark:text-[#60A5FA] tabular-nums mt-0.5 shrink-0">
                0{idx + 1}.
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
