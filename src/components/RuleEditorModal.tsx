import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  BlockAction,
  BlockingLayer,
  BlockingRule,
  MatchType,
  RiskLevel,
  RuleCategory,
} from '../types';

interface RuleEditorModalProps {
  open: boolean;
  editingRule: BlockingRule | null;
  onClose: () => void;
  onSave: (rule: BlockingRule) => void;
}

function guessHostFromPattern(pattern: string): string {
  const cleaned = pattern.replace(/\\\./g, '.').replace(/^\^https\?:\/\/|\\\/.*$/g, '');
  const match = cleaned.match(/([a-z0-9-]+\.)+[a-z]{2,}/i);
  return match ? match[0].toLowerCase() : '';
}

export function RuleEditorModal({
  open,
  editingRule,
  onClose,
  onSave,
}: RuleEditorModalProps) {
  const [name, setName] = useState('');
  const [appLabel, setAppLabel] = useState('');
  const [category, setCategory] = useState<RuleCategory>('app');
  const [layer, setLayer] = useState<BlockingLayer>('dns');
  const [matchType, setMatchType] = useState<MatchType>('domain_suffix');
  const [pattern, setPattern] = useState('');
  const [action, setAction] = useState<BlockAction>('reject');
  const [mitmHost, setMitmHost] = useState('');
  const [risk, setRisk] = useState<RiskLevel>('low');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingRule) {
      setName(editingRule.name);
      setAppLabel(editingRule.appLabel);
      setCategory(editingRule.category);
      setLayer(editingRule.layer);
      setMatchType(editingRule.matchType);
      setPattern(editingRule.pattern);
      setAction(editingRule.action);
      setMitmHost(editingRule.mitmHost ?? '');
      setRisk(editingRule.risk);
      setNote(editingRule.note);
    } else {
      setName('');
      setAppLabel('');
      setCategory('app');
      setLayer('dns');
      setMatchType('domain_suffix');
      setPattern('');
      setAction('reject');
      setMitmHost('');
      setRisk('low');
      setNote('');
    }
    setError('');
  }, [open, editingRule]);

  if (!open) return null;

  const handleLayerChange = (nextLayer: BlockingLayer) => {
    setLayer(nextLayer);
    if (nextLayer === 'dns') {
      setMatchType('domain_suffix');
      setAction('reject');
    } else if (nextLayer === 'rewrite') {
      setMatchType('regex');
      setAction('reject-dict');
    } else {
      setMatchType('css');
      setAction('css-hide');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPattern = pattern.trim();

    if (!trimmedName) {
      setError('请输入规则名称。');
      return;
    }
    if (!trimmedPattern) {
      setError('请输入要匹配的域名、正则或 CSS 选择器。');
      return;
    }
    if (matchType === 'domain' || matchType === 'domain_suffix') {
      if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(trimmedPattern)) {
        setError('域名格式不正确，例如：ad.example.com 或 example.com');
        return;
      }
    }
    if (matchType === 'regex') {
      try {
        // Validate regex compilation before saving
        new RegExp(trimmedPattern);
      } catch {
        setError('正则表达式语法无效，请检查转义字符与括号。');
        return;
      }
    }

    const requiresMitm = layer === 'rewrite';
    const resolvedMitm = requiresMitm
      ? (mitmHost.trim() || guessHostFromPattern(trimmedPattern))
      : undefined;

    if (requiresMitm && !resolvedMitm) {
      setError('HTTP 重写规则需要填写对应的 MITM 域名，例如：api.example.com');
      return;
    }

    const rule: BlockingRule = {
      id: editingRule ? editingRule.id : `custom-${Date.now()}`,
      name: trimmedName,
      appLabel: appLabel.trim() || '自定义规则',
      category,
      layer,
      matchType,
      pattern: trimmedPattern,
      action,
      requiresMitm,
      mitmHost: resolvedMitm,
      risk,
      note: note.trim() || '用户自定义源头阻断规则。',
      defaultEnabled: true,
      isCustom: true,
    };

    onSave(rule);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rule-editor-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto clean-scroll rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB] dark:border-[#1F2937]">
          <h2 id="rule-editor-title" className="text-[16px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
            {editingRule ? '编辑自定义规则' : '添加自定义规则'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭窗口"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#7F1D1D]/20 text-[13px] text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                规则名称
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：某 App 开屏接口"
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[14px] text-[#111827] dark:text-[#F3F4F6]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                目标应用 / 来源
              </span>
              <input
                type="text"
                value={appLabel}
                onChange={(e) => setAppLabel(e.target.value)}
                placeholder="例如：某视频 App"
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[14px] text-[#111827] dark:text-[#F3F4F6]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">阻断层</span>
              <select
                value={layer}
                onChange={(e) => handleLayerChange(e.target.value as BlockingLayer)}
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6]"
              >
                <option value="dns">DNS 源头拦截</option>
                <option value="rewrite">HTTP 重写空响应</option>
                <option value="safari">Safari 内容拦截</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">分类</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RuleCategory)}
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6]"
              >
                <option value="app">主流 App 开屏</option>
                <option value="sdk">广告联盟 SDK</option>
                <option value="redirect">跳转与摇一摇</option>
                <option value="safari">Safari 网页</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">风险等级</span>
              <select
                value={risk}
                onChange={(e) => setRisk(e.target.value as RiskLevel)}
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6]"
              >
                <option value="low">低风险</option>
                <option value="medium">中风险</option>
                <option value="high">谨慎启用</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">匹配类型</span>
              <select
                value={matchType}
                onChange={(e) => setMatchType(e.target.value as MatchType)}
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6]"
              >
                <option value="domain_suffix">域名后缀 (DOMAIN-SUFFIX)</option>
                <option value="domain">精确域名 (DOMAIN)</option>
                <option value="regex">URL 正则 (REGEX)</option>
                <option value="css">CSS 选择器 (Safari)</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">阻断动作</span>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as BlockAction)}
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6]"
              >
                <option value="reject">阻断请求 (REJECT)</option>
                <option value="reject-dict">返回空字典 (reject-dict)</option>
                <option value="reject-200">返回 200 空响应 (reject-200)</option>
                <option value="reject-img">返回透明图 (reject-img)</option>
                <option value="css-hide">渲染前隐藏 (css-display-none)</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">
              {matchType === 'regex'
                ? '正则表达式'
                : matchType === 'css'
                  ? 'CSS 选择器'
                  : '目标域名'}
            </span>
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder={
                matchType === 'regex'
                  ? '^https?:\\/\\/api\\.example\\.com\\/v1\\/splash'
                  : matchType === 'css'
                    ? '.splash-overlay, .open-app-bar'
                    : 'ad.example.com'
              }
              className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[13px] font-mono text-[#111827] dark:text-[#F3F4F6]"
            />
          </label>

          {layer === 'rewrite' && (
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">
                MITM 解密域名
              </span>
              <input
                type="text"
                value={mitmHost}
                onChange={(e) => setMitmHost(e.target.value)}
                placeholder="例如：api.example.com（留空将尝试自动提取）"
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[13px] font-mono text-[#111827] dark:text-[#F3F4F6]"
              />
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB]">
              兼容性备注（可选）
            </span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="记录规则来源、可能影响的接口或缓存清理提示"
              className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6]"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F62FE] hover:bg-[#004EEB] text-white text-[13px] font-medium transition-colors cursor-pointer"
            >
              {editingRule ? '保存修改' : '添加并启用'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
