import { ArrowRight } from 'lucide-react';
import type { AppView } from '../types';

interface GuideViewProps {
  onNavigate: (view: AppView) => void;
}

const GUIDE_SECTIONS = [
  {
    index: '01',
    title: '为什么有些 App 配好规则后，首次启动仍会闪出开屏图？',
    summary: '本地磁盘缓存机制导致的正常现象',
    body: [
      '绝大多数主流 App 会在你上一次打开时，把次日要展示的开屏图片或视频提前下载到手机沙盒缓存中。',
      '规则生效后，新的开屏下发请求已被彻底拦下，但 App 在冷启动瞬间可能仍会读取磁盘里残留的旧素材。',
      '解决方法：彻底划掉后台 App 后重启 1–2 次；若仍出现，在 App 内清理缓存或卸载重装一次，之后便不会再下载新素材。',
    ],
  },
  {
    index: '02',
    title: '为什么优先用空字典（reject-dict）而不是粗暴断网（reject）？',
    summary: '防止 App 超时白屏与反复重试耗电',
    body: [
      '直接返回连接失败（REJECT）时，部分 App 的启动页会以为是网络波动，卡在白屏/Logo 页等待 3–5 秒超时，甚至触发多次重试请求反而费电。',
      '使用 reject-dict 返回合法的 HTTP 200 状态码和空的 JSON 对象 `{}`，App 解析后立刻认为“本次没有广告配置”，会毫无停顿地直接切入主界面。',
      '对于纯粹的广告联盟独立域名（如穿山甲、优量汇、百度联盟），直接使用 DNS NXDOMAIN 或 REJECT 即可，因为主业务根本不依赖这些域名。',
    ],
  },
  {
    index: '03',
    title: '摇一摇、扭一扭强制跳转是怎么被制止的？',
    summary: '切断物料下发与跳转归因两个环节',
    body: [
      '摇一摇跳转的本质是开屏广告接口返回了灵敏度阈值（陀螺仪加速度参数）和目标 Universal Link / 跳转中转域名。',
      '在 L2 重写层把开屏接口替换为 `{}` 后，客户端收不到摇一摇配置，陀螺仪触发器根本不会被注册，自然不会误跳。',
      '同时在 L1 DNS 层屏蔽常见强跳中转域名（如 union-click.jd.com），作为双保险彻底切断外跳链路。',
    ],
  },
  {
    index: '04',
    title: '极致省电与低占用的最佳搭配建议',
    summary: '根据你是否已有代理工具二选一',
    body: [
      '如果你平时不开 Surge / Loon / 圈 X / 小火箭：直接导出 `.mobileconfig`（选 AdGuard DNS 或填你的 NextDNS 专属 ID），安装到 iOS「设置 → 通用 → VPN 与设备管理 → DNS」即可。0 常驻后台、不占用 VPN 槽位、几乎零耗电。',
      '如果你平时本就常开代理工具：把导出的模块文件导入即可，同时享受 DNS 域名阻断 + 主流 App 开屏接口空字典重写。相比挂载大量 JS 响应修改脚本，纯正则空响应内存占用极小，也不容易触发系统杀后台。',
      '网页端统一配合 Safari 内容拦截规则，彻底消除“打开 App 继续阅读”浮层和网页全屏开屏弹窗。',
    ],
  },
  {
    index: '05',
    title: '关于 HTTPS MITM 证书信任与兼容性边界',
    summary: '保持安全与高适配的核心原则',
    body: [
      '只有 L2 重写层（用于处理与主业务同域名的开屏接口）需要开启代理工具的 HTTPS 解密与本机自签根证书信任。净启导出的模块只列出了确实需要解密的精准域名，绝不开启全局解密。',
      '银行、支付、Apple ID 与微信聊天域名均不在 MITM 列表中，确保高安全应用完全不受影响。',
      '如果未来某款 App 更新接口导致某条规则不再命中或异常，只需在「规则库」里单独关闭该条或追加自定义规则，重新导出即可。',
    ],
  },
];

export function GuideView({ onNavigate }: GuideViewProps) {
  return (
    <div className="space-y-8">
      <section className="space-y-2 max-w-2xl">
        <p className="text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
          原理与实战排查
        </p>
        <h2 className="text-[24px] md:text-[28px] font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB]">
          避坑与极低功耗部署指南
        </h2>
        <p className="text-[14px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
          理解缓存、空字典响应与 MITM 边界，让你在 iOS 上稳定实现“直接不显示广告”且不误伤正常功能。
        </p>
      </section>

      <div className="border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl bg-white dark:bg-[#111827] divide-y divide-[#E5E7EB] dark:divide-[#1F2937]">
        {GUIDE_SECTIONS.map((sec) => (
          <article key={sec.index} className="p-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="font-mono font-semibold text-[#0F62FE] dark:text-[#60A5FA]">
                {sec.index}
              </span>
              <span aria-hidden="true">·</span>
              <span>{sec.summary}</span>
            </div>
            <h3 className="text-[16px] md:text-[17px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
              {sec.title}
            </h3>
            <div className="space-y-2 text-[14px] leading-relaxed text-[#4B5563] dark:text-[#D1D5DB] max-w-3xl">
              {sec.body.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div className="p-6 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
            想先验证某条开屏接口是否会被拦截？
          </h3>
          <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            把抓取到的域名或 URL 粘贴到测试实验室，即可实时看到命中规则与返回动作。
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('test')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F62FE] hover:bg-[#004EEB] text-white text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>前往拦截测试</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
