import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw, Plus, CheckCircle2, ShieldAlert } from 'lucide-react';
import { ACTION_LABELS, LAYER_LABELS, TEST_SAMPLES } from '../data/rules';
import { matchRequestAgainstRules } from '../lib/matcher';
import type { BlockingRule, TestSample } from '../types';

interface TestLabViewProps {
  enabledRules: BlockingRule[];
  onQuickAddDomainRule: (host: string) => void;
}

type SimPhase = 'idle' | 'dns' | 'fetch' | 'render' | 'done';

export function TestLabView({ enabledRules, onQuickAddDomainRule }: TestLabViewProps) {
  const [selectedSampleId, setSelectedSampleId] = useState<string>(TEST_SAMPLES[0].id);
  const [inputUrl, setInputUrl] = useState<string>(TEST_SAMPLES[0].url);
  const [phase, setPhase] = useState<SimPhase>('idle');
  const [countdownMs, setCountdownMs] = useState<number>(0);
  const timersRef = useRef<number[]>([]);

  const selectedSample: TestSample = useMemo(
    () => TEST_SAMPLES.find((s) => s.id === selectedSampleId) ?? TEST_SAMPLES[0],
    [selectedSampleId]
  );

  const matchResult = useMemo(
    () => matchRequestAgainstRules(inputUrl, enabledRules),
    [inputUrl, enabledRules]
  );

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleSelectSample = (sample: TestSample) => {
    clearTimers();
    setSelectedSampleId(sample.id);
    setInputUrl(sample.url);
    setPhase('idle');
    setCountdownMs(0);
  };

  const handleReset = () => {
    clearTimers();
    setPhase('idle');
    setCountdownMs(0);
  };

  const handleRunSimulation = () => {
    clearTimers();
    setPhase('dns');
    setCountdownMs(selectedSample.unblockedDurationMs);

    const t1 = window.setTimeout(() => {
      setPhase('fetch');
    }, 380);

    const t2 = window.setTimeout(() => {
      setPhase('render');
      setCountdownMs(Math.round(selectedSample.unblockedDurationMs * 0.65));
    }, 900);

    const t3 = window.setTimeout(() => {
      setPhase('done');
      setCountdownMs(0);
    }, 2350);

    timersRef.current = [t1, t2, t3];
  };

  const unblockedStepText = (() => {
    if (phase === 'idle') return '等待启动测试';
    if (phase === 'dns') return '正在解析广告服务器域名…';
    if (phase === 'fetch') return '正在建立 TLS 并下载开屏素材…';
    if (phase === 'render') return '渲染全屏开屏并监听摇一摇跳转…';
    return '倒计时结束，延迟进入主页';
  })();

  const blockedStepText = (() => {
    if (phase === 'idle') return '等待启动测试';
    if (!matchResult.matched) {
      if (phase === 'dns') return '正在解析目标域名…';
      if (phase === 'fetch') return '未命中规则，请求已放行…';
      if (phase === 'render') return '广告正常渲染中…';
      return '未拦截（请启用对应规则）';
    }
    if (matchResult.effectiveLayer === 'dns') {
      return phase === 'dns'
        ? 'DNS 解析层命中，返回 NXDOMAIN'
        : '连接未建立，0ms 直达主页';
    }
    if (matchResult.effectiveLayer === 'rewrite') {
      if (phase === 'dns') return '域名与主业务共用，放行解析…';
      return '重写层命中，返回 {} 空字典，直达主页';
    }
    return 'Safari 内容拦截器已屏蔽该脚本/浮层';
  })();

  return (
    <div className="space-y-8">
      <div className="space-y-1 max-w-2xl">
        <h2 className="text-[22px] md:text-[24px] font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB]">
          源头拦截测试实验室
        </h2>
        <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
          输入任意广告域名、开屏接口 URL 或跳转链接，实时使用你当前启用的规则集进行匹配验证，并对比冷启动时序。
        </p>
      </div>

      {/* Real-Time Request Matcher */}
      <section className="p-5 md:p-6 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] space-y-5">
        <div className="space-y-2.5">
          <label
            htmlFor="test-url-input"
            className="block text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]"
          >
            测试目标（域名或完整 HTTP/HTTPS 请求）
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="test-url-input"
              type="text"
              value={inputUrl}
              onChange={(e) => {
                setInputUrl(e.target.value);
                if (phase !== 'idle') handleReset();
              }}
              placeholder="例如：https://app.bilibili.com/x/v2/splash/list"
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#0B0F19] font-mono text-[13px] text-[#111827] dark:text-[#F3F4F6]"
            />
            <button
              type="button"
              onClick={handleRunSimulation}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F62FE] hover:bg-[#004EEB] text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              <span>运行启动对比测试</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
              典型样本：
            </span>
            {TEST_SAMPLES.map((sample) => {
              const isSelected = sample.id === selectedSampleId && inputUrl === sample.url;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                    isSelected
                      ? 'border-[#0F62FE] bg-[#0F62FE]/10 text-[#0F62FE] dark:text-[#60A5FA]'
                      : 'border-[#E5E7EB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#0B0F19] text-[#4B5563] dark:text-[#D1D5DB] hover:border-[#9CA3AF]'
                  }`}
                >
                  {sample.appName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Match Result */}
        <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#1F2937] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {matchResult.matched ? (
                <CheckCircle2 className="w-5 h-5 text-[#16A34A] dark:text-[#4ADE80] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-[#D97706] dark:text-[#FBBF24] shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  {matchResult.matched ? '已从源头制止，广告不会显示' : '当前未命中任何已启用规则'}
                </div>
                <div className="text-[13px] font-mono text-[#4B5563] dark:text-[#9CA3AF]">
                  {matchResult.simulatedResponse}
                </div>
              </div>
            </div>

            {!matchResult.matched && matchResult.normalizedHost && (
              <button
                type="button"
                onClick={() => onQuickAddDomainRule(matchResult.normalizedHost)}
                className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] text-[12px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>将 {matchResult.normalizedHost} 加入 DNS 阻断</span>
              </button>
            )}
          </div>

          <p className="text-[13px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            {matchResult.explanation}
          </p>

          {matchResult.matchedRules.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                命中的生效规则（共 {matchResult.matchedRules.length} 条，按最早生效层排序）
              </div>
              <div className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937] border border-[#E5E7EB] dark:border-[#1F2937] rounded-lg">
                {matchResult.matchedRules.map((r) => (
                  <div key={r.id} className="px-3.5 py-2.5 space-y-1 text-[12px]">
                    <div className="flex flex-wrap items-center gap-2 text-[#6B7280] dark:text-[#9CA3AF]">
                      <span className="font-semibold text-[#111827] dark:text-[#F3F4F6]">{r.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{LAYER_LABELS[r.layer]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ACTION_LABELS[r.action]}</span>
                    </div>
                    <div className="font-mono text-[#4B5563] dark:text-[#9CA3AF] break-all">
                      {r.pattern}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Side-by-Side Cold-Start Comparison */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-[17px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
              冷启动过程对比演示（{selectedSample.appName}）
            </h3>
            <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
              直观感受“制止请求发生”与“广告先加载出来”在等待时长与界面呈现上的区别
            </p>
          </div>
          {phase !== 'idle' && (
            <button
              type="button"
              onClick={handleReset}
              className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D1D5DB] dark:border-[#374151] text-[12px] font-medium text-[#4B5563] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置演示</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Unblocked Side */}
          <div className="flex flex-col rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                未启用源头阻断
              </span>
              <span className="text-[12px] font-mono tabular-nums text-[#DC2626] dark:text-[#F87171]">
                约 {(selectedSample.unblockedDurationMs / 1000).toFixed(1)}s 阻塞
              </span>
            </div>

            <div className="p-5 flex-1 flex flex-col gap-4">
              {/* Simulated Phone Viewport */}
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#374151] bg-[#F3F4F6] dark:bg-[#0B0F19] h-[196px] p-4 flex flex-col justify-between transition-opacity duration-200">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280]">
                  <span>9:41</span>
                  <span>
                    {phase === 'render'
                      ? `跳过 ${(countdownMs / 1000).toFixed(1)}s`
                      : phase === 'done'
                        ? '主界面'
                        : selectedSample.appName}
                  </span>
                </div>

                {phase === 'idle' && (
                  <div className="text-center text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
                    点击上方“运行启动对比测试”开始
                  </div>
                )}

                {(phase === 'dns' || phase === 'fetch') && (
                  <div className="text-center space-y-1.5">
                    <div className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                      {unblockedStepText}
                    </div>
                    <div className="text-[11px] font-mono text-[#6B7280]">
                      正在消耗流量并唤醒无线模块
                    </div>
                  </div>
                )}

                {phase === 'render' && (
                  <div className="rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#7F1D1D]/25 p-3.5 text-center space-y-1">
                    <div className="text-[13px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                      {selectedSample.adCreativeLabel}
                    </div>
                    <div className="text-[11px] text-[#DC2626] dark:text-[#F87171]">
                      广告已加载并渲染 · 轻晃手机可能误跳转
                    </div>
                  </div>
                )}

                {phase === 'done' && (
                  <div className="rounded-lg border border-[#E5E7EB] dark:border-[#374151] bg-white dark:bg-[#111827] p-3.5 text-center space-y-1">
                    <div className="text-[13px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      {selectedSample.targetScreenLabel}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                      已白等 {(selectedSample.unblockedDurationMs / 1000).toFixed(1)} 秒并下载广告物料
                    </div>
                  </div>
                )}

                <div className="h-1 w-full rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
                  <div
                    className={`h-full bg-[#DC2626] transition-transform duration-300 origin-left ${
                      phase === 'idle'
                        ? 'scale-x-0'
                        : phase === 'dns'
                          ? 'scale-x-25'
                          : phase === 'fetch'
                            ? 'scale-x-50'
                            : phase === 'render'
                              ? 'scale-x-85'
                              : 'scale-x-100'
                    }`}
                  />
                </div>
              </div>

              <p className="text-[12px] leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
                {selectedSample.unblockedOutcome}
              </p>
            </div>
          </div>

          {/* Blocked Side */}
          <div className="flex flex-col rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                已启用净启源头阻断
              </span>
              <span
                className={`text-[12px] font-mono tabular-nums ${
                  matchResult.matched
                    ? 'text-[#16A34A] dark:text-[#4ADE80]'
                    : 'text-[#D97706] dark:text-[#FBBF24]'
                }`}
              >
                {matchResult.matched ? '0.0s 零等待' : '规则未启用'}
              </span>
            </div>

            <div className="p-5 flex-1 flex flex-col gap-4">
              <div className="rounded-xl border border-[#E5E7EB] dark:border-[#374151] bg-[#F3F4F6] dark:bg-[#0B0F19] h-[196px] p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280]">
                  <span>9:41</span>
                  <span>
                    {phase !== 'idle' && matchResult.matched
                      ? '直达主页'
                      : selectedSample.appName}
                  </span>
                </div>

                {phase === 'idle' && (
                  <div className="text-center text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
                    点击上方“运行启动对比测试”开始
                  </div>
                )}

                {phase !== 'idle' && matchResult.matched && (
                  <div className="rounded-lg border border-[#86EFAC] dark:border-[#166534] bg-[#F0FDF4] dark:bg-[#14532D]/25 p-3.5 text-center space-y-1">
                    <div className="text-[13px] font-semibold text-[#15803D] dark:text-[#4ADE80]">
                      直接进入 · {selectedSample.targetScreenLabel}
                    </div>
                    <div className="text-[11px] text-[#166534] dark:text-[#86EFAC]">
                      {blockedStepText}
                    </div>
                  </div>
                )}

                {phase !== 'idle' && !matchResult.matched && (
                  <div className="rounded-lg border border-[#FCD34D] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#78350F]/25 p-3.5 text-center space-y-1">
                    <div className="text-[13px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                      当前规则未覆盖该地址
                    </div>
                    <div className="text-[11px] text-[#92400E] dark:text-[#FBBF24]">
                      可点上方按钮一键加入 DNS 阻断
                    </div>
                  </div>
                )}

                <div className="h-1 w-full rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] overflow-hidden">
                  <div
                    className={`h-full transition-transform duration-200 origin-left ${
                      matchResult.matched ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                    } ${phase === 'idle' ? 'scale-x-0' : 'scale-x-100'}`}
                  />
                </div>
              </div>

              <p className="text-[12px] leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
                {matchResult.matched
                  ? selectedSample.blockedOutcome
                  : '当前已启用规则未命中此测试地址，开启对应规则或新增自定义规则后再试一次。'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
