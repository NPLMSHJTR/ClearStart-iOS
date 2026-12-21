import { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, RotateCcw } from 'lucide-react';
import type { BlockingLayer, BlockingRule, RuleCategory } from '../types';
import { ACTION_LABELS, CATEGORY_LABELS, LAYER_LABELS, RISK_LABELS } from '../data/rules';
import { RuleEditorModal } from './RuleEditorModal';

interface RulesViewProps {
  allRules: BlockingRule[];
  enabledIdSet: Set<string>;
  layerFilter: BlockingLayer | 'all';
  onLayerFilterChange: (layer: BlockingLayer | 'all') => void;
  onToggleRule: (id: string) => void;
  onBulkToggle: (ids: string[], enable: boolean) => void;
  onSaveCustomRule: (rule: BlockingRule) => void;
  onDeleteCustomRule: (id: string) => void;
  onResetDefaults: () => void;
}

export function RulesView({
  allRules,
  enabledIdSet,
  layerFilter,
  onLayerFilterChange,
  onToggleRule,
  onBulkToggle,
  onSaveCustomRule,
  onDeleteCustomRule,
  onResetDefaults,
}: RulesViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<RuleCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<BlockingRule | null>(null);

  const filteredRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allRules.filter((rule) => {
      if (layerFilter !== 'all' && rule.layer !== layerFilter) return false;
      if (categoryFilter !== 'all' && rule.category !== categoryFilter) return false;
      const isEnabled = enabledIdSet.has(rule.id);
      if (statusFilter === 'enabled' && !isEnabled) return false;
      if (statusFilter === 'disabled' && isEnabled) return false;
      if (!q) return true;
      return (
        rule.name.toLowerCase().includes(q) ||
        rule.pattern.toLowerCase().includes(q) ||
        rule.appLabel.toLowerCase().includes(q) ||
        rule.note.toLowerCase().includes(q)
      );
    });
  }, [allRules, layerFilter, categoryFilter, statusFilter, enabledIdSet, query]);

  const filteredIds = useMemo(() => filteredRules.map((r) => r.id), [filteredRules]);

  const handleOpenCreate = () => {
    setEditingRule(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (rule: BlockingRule) => {
    setEditingRule(rule);
    setModalOpen(true);
  };

  const handleResetFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
    onLayerFilterChange('all');
  };

  const riskColorClass = (risk: BlockingRule['risk']) => {
    if (risk === 'low') return 'text-[#16A34A] dark:text-[#4ADE80]';
    if (risk === 'medium') return 'text-[#D97706] dark:text-[#FBBF24]';
    return 'text-[#DC2626] dark:text-[#F87171]';
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-[22px] md:text-[24px] font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB]">
            规则库与适配目录
          </h2>
          <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            按需勾选 DNS 域名、App 空字典重写与 Safari 遮罩规则，所有修改即时生效并自动本地保存。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>恢复默认</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F62FE] hover:bg-[#004EEB] text-white text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>添加规则</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索 App 名称、域名、正则或备注..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-[#F9FAFB] dark:bg-[#0B0F19] text-[13px] text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF]"
            />
          </div>

          {/* Interactive Layer Segmented Control */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1F2937] overflow-x-auto clean-scroll shrink-0">
            {(
              [
                { id: 'all', label: '全部层级' },
                { id: 'dns', label: 'DNS 源头' },
                { id: 'rewrite', label: 'HTTP 重写' },
                { id: 'safari', label: 'Safari 网页' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onLayerFilterChange(tab.id)}
                className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  layerFilter === tab.id
                    ? 'bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="按分类筛选"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as RuleCategory | 'all')}
              className="px-2.5 py-1.5 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[12px] text-[#374151] dark:text-[#D1D5DB]"
            >
              <option value="all">全部分类</option>
              <option value="sdk">{CATEGORY_LABELS.sdk}</option>
              <option value="app">{CATEGORY_LABELS.app}</option>
              <option value="redirect">{CATEGORY_LABELS.redirect}</option>
              <option value="safari">{CATEGORY_LABELS.safari}</option>
            </select>

            <select
              aria-label="按状态筛选"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'enabled' | 'disabled')}
              className="px-2.5 py-1.5 rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#0B0F19] text-[12px] text-[#374151] dark:text-[#D1D5DB]"
            >
              <option value="all">全部状态</option>
              <option value="enabled">仅看已启用</option>
              <option value="disabled">仅看未启用</option>
            </select>

            <span className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums ml-1">
              共 {filteredRules.length} 条
            </span>
          </div>

          {filteredIds.length > 0 && (
            <div className="flex items-center gap-3 text-[12px]">
              <button
                type="button"
                onClick={() => onBulkToggle(filteredIds, true)}
                className="font-medium text-[#0F62FE] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
              >
                全选当前结果
              </button>
              <span className="text-[#D1D5DB] dark:text-[#374151]" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                onClick={() => onBulkToggle(filteredIds, false)}
                className="font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:underline whitespace-nowrap cursor-pointer"
              >
                全部关闭
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Rule List */}
      {filteredRules.length === 0 ? (
        <div className="py-16 px-6 rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-center space-y-3">
          <p className="text-[15px] font-medium text-[#111827] dark:text-[#F9FAFB]">
            没有找到符合条件的规则
          </p>
          <p className="text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            可以尝试放宽搜索关键词，或将你需要拦截的域名直接添加到自定义规则中。
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3.5 py-2 rounded-lg border border-[#D1D5DB] dark:border-[#374151] text-[13px] font-medium text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
            >
              重置筛选条件
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="px-3.5 py-2 rounded-lg bg-[#0F62FE] hover:bg-[#004EEB] text-white text-[13px] font-medium transition-colors cursor-pointer"
            >
              新增自定义规则
            </button>
          </div>
        </div>
      ) : (
        <div className="border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl bg-white dark:bg-[#111827] divide-y divide-[#E5E7EB] dark:divide-[#1F2937] overflow-hidden">
          {filteredRules.map((rule) => {
            const enabled = enabledIdSet.has(rule.id);
            return (
              <div
                key={rule.id}
                className="p-4 md:px-5 md:py-4 flex items-start justify-between gap-4 hover:bg-[#F9FAFB] dark:hover:bg-[#1F2937]/35 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
                    <span className="font-medium text-[#374151] dark:text-[#D1D5DB]">
                      {rule.appLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{LAYER_LABELS[rule.layer]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ACTION_LABELS[rule.action]}</span>
                    <span aria-hidden="true">·</span>
                    <span className={riskColorClass(rule.risk)}>{RISK_LABELS[rule.risk]}</span>
                    {rule.requiresMitm && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>需 MITM</span>
                      </>
                    )}
                    {rule.isCustom && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#0F62FE] dark:text-[#60A5FA]">自定义</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <h3 className="text-[14px] md:text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      {rule.name}
                    </h3>
                  </div>

                  <div className="font-mono text-[12px] text-[#4B5563] dark:text-[#9CA3AF] break-all">
                    {rule.pattern}
                  </div>

                  <p className="text-[12px] leading-relaxed text-[#6B7280] dark:text-[#9CA3AF]">
                    {rule.note}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-1">
                  {rule.isCustom && (
                    <div className="flex items-center gap-1 mr-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(rule)}
                        aria-label={`编辑规则 ${rule.name}`}
                        className="p-2 rounded-lg text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomRule(rule.id)}
                        aria-label={`删除规则 ${rule.name}`}
                        className="p-2 rounded-lg text-[#6B7280] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/20 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`${enabled ? '关闭' : '启用'} ${rule.name}`}
                    onClick={() => onToggleRule(rule.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 cursor-pointer ${
                      enabled
                        ? 'bg-[#0F62FE]'
                        : 'bg-[#D1D5DB] dark:bg-[#374151]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                        enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RuleEditorModal
        open={modalOpen}
        editingRule={editingRule}
        onClose={() => setModalOpen(false)}
        onSave={(rule) => {
          onSaveCustomRule(rule);
          setModalOpen(false);
        }}
      />
    </div>
  );
}
