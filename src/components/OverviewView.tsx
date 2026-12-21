import { ArrowRight, Download, FlaskConical, ShieldCheck } from 'lucide-react';
import type { AppView, BlockingLayer, BlockingRule } from '../types';
import { formatBytes } from '../lib/compilers';

interface OverviewViewProps {
  allRules: BlockingRule[];
  enabledRules: BlockingRule[];
  mitmHostCount: number;
  mobileConfigBytes: number;
  surgeModuleBytes: number;
  onNavigate: (view: AppView) => void;
  onApplyPreset: (preset: 'dns-only' | 'balanced' | 'full') => void;
  onOpenLayerRules: (layer: BlockingLayer) => void;
}

const COMPARISON_ROWS = [
  {
    approach: 'L1 系统加密 DNS 描述文件',
    mechanism: '解析阶段直接返回 NXDOMAIN',
    background: '无常驻后台进程',
    memory: '0 MB 额外占用',
    battery: '近乎零额外耗电',
    flash: '无闪现，请求未发出',
    cert: '不需要信任证书',
    tag: '推荐基础层',
  },
  {
    approach: 'L2 HTTP/HTTPS 重写模块',
    mechanism: '返回 {} 空字典或 200 空体',
    background: '仅依托现有代理工具',
    memory: '约数 MB（无 JS 引擎）',
    battery: '极低，按域名触发',
    flash: '无闪现，直接进首页',
    cert: '需信任本机自签证书',
    tag: '顽固开屏主力',
  },
  {
    approach: 'L3 Safari 内容拦截器',
    mechanism: 'WebKit 编译级阻断与隐藏',
    background: '无常驻后台进程',
    memory: '由浏览器内核托管',
    battery: '零额外耗电',
    flash: '无弹窗与强跳浮层',
    cert: '不需要信任证书',
    tag: '网页端必备',
  },
  {
    approach: '截图识别 / 自动点击跳过',
    mechanism: '先渲染广告再模拟点击',
    background: '需持续监听屏幕或触发',
    memory: '高（图像/脚本常驻）',
    battery: '明显增加耗电与发热',
    flash: '仍会先闪现开屏与音效',
    cert: '不需要',
    tag: '本工具不采用',
  },
];

export function OverviewView({
  allRules,
  enabledRules,
  mitmHostCount,
  mobileConfigBytes,
  surgeModuleBytes,
  onNavigate,
  onApplyPreset,
  onOpenLayerRules,
}: OverviewViewProps) {
  const dnsEnabled = enabledRules.filter((r) => r.layer === 'dns').length;
  const rewriteEnabled = enabledRules.filter((r) => r.layer === 'rewrite').length;
  const safariEnabled = enabledRules.filter((r) => r.layer === 'safari').length;

  const dnsTotal = allRules.filter((r) => r.layer === 'dns').length;
  const rewriteTotal = allRules.filter((r) => r.layer === 'rewrite').length;
  const safariTotal = allRules.filter((r) => r.layer === 'safari').length;

  return (
    <div className="space-y-8">
      {/* Hero Summary */}
      <section className="space-y-4">
        <div className="space-y-2.5 max-w-3xl">
          <p className="text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            iOS 源头阻断配置工作台 · 零自动点击 · 纯本地编译
          </p>
          <h2 className="text-[28px] md:text-[34px] font-semibold tracking-tight leading-[1.2] text-[#111827] dark:text-[#F9FAFB] [text-wrap:balance]">
            在开屏与跳转发生前直接制止，不闪现、不驻留、不耗电
          </h2>
          <p className="text-[15px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] max-w-2xl">
            不同于等广告弹出后再去点“跳过”的做法，净启在 iOS 原生加密 DNS、HTTP 重写空字典与 Safari 内容拦截三个层级直接切断广告请求，导出真实可用的轻量配置文件。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('export')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F62FE] hover:bg-[#004EEB] text-white text-[14px] font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>生成并导出 iOS 配置</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('test')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[#111827] dark:text-[#F3F4F6] text-[14px] font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <FlaskConical className="w-4 h-4 shrink-0" />
            <span>运行启动对比测试</span>
          </button>
        </div>
      </section>

      {/* Real-time Metric Strip (Single Flat Surface, Hairline Dividers) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E5E7EB] dark:bg-[#1F2937] border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl overflow-hidden">
        <div className="p-5 space-y-1 bg-white dark:bg-[#111827]">
          <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">当前启用规则</p>
          <p className="text-[24px] font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
            {enabledRules.length}
            <span className="text-[14px] font-normal text-[#9CA3AF] ml-1">/ {allRules.length}</span>
          </p>
          <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">覆盖 4 类广告与跳转源</p>
        </div>

        <div className="p-5 space-y-1 bg-white dark:bg-[#111827]">
          <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">DNS 描述文件体积</p>
          <p className="text-[24px] font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
            {formatBytes(mobileConfigBytes)}
          </p>
          <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">0 常驻内存 · 系统原生</p>
        </div>

        <div className="p-5 space-y-1 bg-white dark:bg-[#111827]">
          <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">代理模块文件体积</p>
          <p className="text-[24px] font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
            {formatBytes(surgeModuleBytes)}
          </p>
          <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">无重型 JS 脚本引擎</p>
        </div>

        <div className="p-5 space-y-1 bg-white dark:bg-[#111827]">
          <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">需解密 MITM 域名</p>
          <p className="text-[24px] font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
            {mitmHostCount}
          </p>
          <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">仅精准匹配开屏接口宿主</p>
        </div>
      </section>

      {/* Quick Presets */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
          <h3 className="text-[17px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
            01. 一键切换阻断方案预设
          </h3>
          <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            按你的 iOS 工具链与省电优先级快速选择组合
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onApplyPreset('dns-only')}
            className="text-left p-5 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:border-[#0F62FE] dark:hover:border-[#3B82F6] transition-colors cursor-pointer space-y-2"
          >
            <div className="text-[12px] font-medium text-[#16A34A] dark:text-[#4ADE80]">
              极低耗电 · 无需代理工具
            </div>
            <h4 className="text-[16px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
              纯 DNS + Safari 轻量包
            </h4>
            <p className="text-[13px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              仅启用低风险广告联盟域名、强跳中转域名与网页遮罩规则，免证书、零后台。
            </p>
          </button>

          <button
            type="button"
            onClick={() => onApplyPreset('balanced')}
            className="text-left p-5 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:border-[#0F62FE] dark:hover:border-[#3B82F6] transition-colors cursor-pointer space-y-2"
          >
            <div className="text-[12px] font-medium text-[#0F62FE] dark:text-[#60A5FA]">
              默认推荐 · 平衡高兼容
            </div>
            <h4 className="text-[16px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
              标准三层源头阻断包
            </h4>
            <p className="text-[13px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              启用所有低风险 DNS、主流 App 空字典开屏重写与 Safari 拦截规则，兼顾无广告与零误伤。
            </p>
          </button>

          <button
            type="button"
            onClick={() => onApplyPreset('full')}
            className="text-left p-5 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:border-[#0F62FE] dark:hover:border-[#3B82F6] transition-colors cursor-pointer space-y-2"
          >
            <div className="text-[12px] font-medium text-[#D97706] dark:text-[#FBBF24]">
              严格模式 · 需自行复核
            </div>
            <h4 className="text-[16px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
              全部内置规则严格包
            </h4>
            <p className="text-[13px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              打开包括中/高风险在内的全部规则，适合熟悉白名单调整的进阶代理用户。
            </p>
          </button>
        </div>
      </section>

      {/* Three-Layer Architecture */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
          <h3 className="text-[17px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
            02. 三层源头阻断机制
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('rules')}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0F62FE] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>管理全部规则</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl bg-white dark:bg-[#111827] divide-y divide-[#E5E7EB] dark:divide-[#1F2937]">
          {[
            {
              layer: 'dns' as BlockingLayer,
              index: 'L1',
              title: '系统级加密 DNS 域名拦截',
              desc: '在 TCP/TLS 握手之前拦截穿山甲、优量汇、百度百青藤、快手联盟与电商强跳中转域名。广告服务器压根无法被访问。',
              count: `${dnsEnabled} / ${dnsTotal} 条启用`,
              meta: '适配 iOS 14+ 原生描述文件与全部代理工具',
            },
            {
              layer: 'rewrite' as BlockingLayer,
              index: 'L2',
              title: 'HTTP/HTTPS 空字典响应重写',
              desc: '面对把开屏接口与主业务放在同一域名下的 App（如微博、知乎、哔哩哔哩、高德），精准匹配路径并返回 {} 空字典，让 App 瞬时跳过等待。',
              count: `${rewriteEnabled} / ${rewriteTotal} 条启用`,
              meta: '适配 Surge · Loon · Quantumult X · Shadowrocket · Egern · Stash',
            },
            {
              layer: 'safari' as BlockingLayer,
              index: 'L3',
              title: 'Safari 编译级内容拦截器',
              desc: '直接从 WebKit 渲染树移除“打开 App 继续阅读”浮层、网页全屏开屏弹窗与外部广告 SDK 脚本，浏览秒开且不误触跳转。',
              count: `${safariEnabled} / ${safariTotal} 条启用`,
              meta: '导出 Apple 标准 JSON 规则 · 零后台运行',
            },
          ].map((item) => (
            <div
              key={item.layer}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
                  <span className="font-mono font-semibold text-[#0F62FE] dark:text-[#60A5FA]">
                    {item.index}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.count}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.meta}</span>
                </div>
                <h4 className="text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  {item.title}
                </h4>
                <p className="text-[13px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                  {item.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLayerRules(item.layer)}
                className="self-start md:self-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] dark:border-[#374151] text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#1F2937] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>查看此层规则</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Objective Comparison Table */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h3 className="text-[17px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
            03. 为什么选源头阻断，而不是自动点击跳过
          </h3>
          <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            iOS 各主流拦截方案在后台占用、耗电、闪现体验与证书要求上的客观对比
          </p>
        </div>

        <div className="border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl bg-white dark:bg-[#111827] overflow-hidden">
          <div className="overflow-x-auto clean-scroll">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#182032] text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  <th className="py-3 px-4">方案层级</th>
                  <th className="py-3 px-4">工作原理</th>
                  <th className="py-3 px-4">内存与后台</th>
                  <th className="py-3 px-4">耗电表现</th>
                  <th className="py-3 px-4">是否闪现广告</th>
                  <th className="py-3 px-4">证书要求</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937] text-[13px]">
                {COMPARISON_ROWS.map((row) => {
                  const isAvoid = row.tag === '本工具不采用';
                  return (
                    <tr
                      key={row.approach}
                      className={
                        isAvoid
                          ? 'bg-[#FEF2F2]/50 dark:bg-[#7F1D1D]/10 text-[#6B7280] dark:text-[#9CA3AF]'
                          : 'hover:bg-[#F9FAFB] dark:hover:bg-[#1F2937]/40 transition-colors'
                      }
                    >
                      <td className="py-3.5 px-4 font-medium text-[#111827] dark:text-[#F3F4F6]">
                        <div>{row.approach}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            isAvoid
                              ? 'text-[#DC2626] dark:text-[#F87171]'
                              : 'text-[#16A34A] dark:text-[#4ADE80]'
                          }`}
                        >
                          {row.tag}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#4B5563] dark:text-[#D1D5DB]">{row.mechanism}</td>
                      <td className="py-3.5 px-4 text-[#4B5563] dark:text-[#D1D5DB]">
                        <div>{row.memory}</div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">{row.background}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[#4B5563] dark:text-[#D1D5DB]">{row.battery}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={
                            isAvoid
                              ? 'text-[#DC2626] dark:text-[#F87171] font-medium'
                              : 'text-[#16A34A] dark:text-[#4ADE80] font-medium'
                          }
                        >
                          {row.flash}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#4B5563] dark:text-[#D1D5DB]">{row.cert}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
