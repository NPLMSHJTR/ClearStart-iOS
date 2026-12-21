import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { ExportView } from './components/ExportView';
import { GuideView } from './components/GuideView';
import { OverviewView } from './components/OverviewView';
import { RulesView } from './components/RulesView';
import { TestLabView } from './components/TestLabView';
import { Toast, type ToastMessage } from './components/Toast';
import { BUILTIN_RULES } from './data/rules';
import { compileConfig, getActiveMitmHosts, getUtf8ByteSize } from './lib/compilers';
import {
  getDefaultEnabledIds,
  loadCustomRules,
  loadDnsConfig,
  loadEnabledIds,
  loadTheme,
  saveCustomRules,
  saveDnsConfig,
  saveEnabledIds,
  saveTheme,
} from './lib/storage';
import type { AppView, BlockingLayer, BlockingRule, DnsConfig, SnapshotPayload } from './types';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [layerFilter, setLayerFilter] = useState<BlockingLayer | 'all'>('all');
  const [enabledRuleIds, setEnabledRuleIds] = useState<string[]>(() => loadEnabledIds());
  const [customRules, setCustomRules] = useState<BlockingRule[]>(() => loadCustomRules());
  const [dnsConfig, setDnsConfig] = useState<DnsConfig>(() => loadDnsConfig());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastSeq = useRef(0);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, text, tone });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveEnabledIds(enabledRuleIds);
  }, [enabledRuleIds]);

  useEffect(() => {
    saveCustomRules(customRules);
  }, [customRules]);

  useEffect(() => {
    saveDnsConfig(dnsConfig);
  }, [dnsConfig]);

  const allRules = useMemo(
    () => [...customRules, ...BUILTIN_RULES],
    [customRules]
  );

  const enabledIdSet = useMemo(
    () => new Set(enabledRuleIds),
    [enabledRuleIds]
  );

  const enabledRules = useMemo(
    () => allRules.filter((r) => enabledIdSet.has(r.id)),
    [allRules, enabledIdSet]
  );

  const mitmHostCount = useMemo(
    () => getActiveMitmHosts(enabledRules).length,
    [enabledRules]
  );

  const mobileConfigBytes = useMemo(
    () => getUtf8ByteSize(compileConfig('mobileconfig', enabledRules, dnsConfig)),
    [enabledRules, dnsConfig]
  );

  const surgeModuleBytes = useMemo(
    () => getUtf8ByteSize(compileConfig('surge', enabledRules, dnsConfig)),
    [enabledRules, dnsConfig]
  );

  const handleToggleRule = (id: string) => {
    setEnabledRuleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkToggle = (ids: string[], enable: boolean) => {
    setEnabledRuleIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (enable) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return Array.from(next);
    });
    notify(enable ? `已启用筛选出的 ${ids.length} 条规则` : `已关闭筛选出的 ${ids.length} 条规则`, 'info');
  };

  const handleApplyPreset = (preset: 'dns-only' | 'balanced' | 'full') => {
    const customIds = customRules.map((r) => r.id);
    if (preset === 'dns-only') {
      const nextBuiltin = BUILTIN_RULES.filter(
        (r) => (r.layer === 'dns' || r.layer === 'safari') && r.risk === 'low'
      ).map((r) => r.id);
      setEnabledRuleIds([...customIds, ...nextBuiltin]);
      notify('已切换为「纯 DNS + Safari 轻量包」', 'success');
      return;
    }
    if (preset === 'balanced') {
      setEnabledRuleIds([...customIds, ...getDefaultEnabledIds()]);
      notify('已切换为「标准三层源头阻断包」', 'success');
      return;
    }
    setEnabledRuleIds(allRules.map((r) => r.id));
    notify('已启用全部规则，导出前请核对中/高风险项', 'info');
  };

  const handleSaveCustomRule = (rule: BlockingRule) => {
    setCustomRules((prev) => {
      const exists = prev.some((r) => r.id === rule.id);
      return exists ? prev.map((r) => (r.id === rule.id ? rule : r)) : [rule, ...prev];
    });
    setEnabledRuleIds((prev) => (prev.includes(rule.id) ? prev : [...prev, rule.id]));
    notify(`已保存自定义规则「${rule.name}」`, 'success');
  };

  const handleDeleteCustomRule = (id: string) => {
    setCustomRules((prev) => prev.filter((r) => r.id !== id));
    setEnabledRuleIds((prev) => prev.filter((item) => item !== id));
    notify('已删除自定义规则', 'info');
  };

  const handleQuickAddDomainRule = (host: string) => {
    const cleanHost = host.trim().toLowerCase();
    if (!cleanHost) return;
    const rule: BlockingRule = {
      id: `custom-${Date.now()}`,
      name: `自定义域名阻断 · ${cleanHost}`,
      category: 'redirect',
      layer: 'dns',
      matchType: 'domain',
      pattern: cleanHost,
      action: 'reject',
      requiresMitm: false,
      appLabel: '测试实验室添加',
      risk: 'medium',
      note: '从拦截测试实验室快速添加，建议验证相关应用主功能不受影响。',
      defaultEnabled: true,
      isCustom: true,
    };
    handleSaveCustomRule(rule);
  };

  const handleResetDefaults = () => {
    setCustomRules([]);
    setEnabledRuleIds(getDefaultEnabledIds());
    notify('已恢复为默认推荐规则集', 'info');
  };

  const handleImportSnapshot = (snapshot: SnapshotPayload) => {
    setCustomRules(snapshot.customRules);
    setEnabledRuleIds(snapshot.enabledRuleIds);
    setDnsConfig(snapshot.dnsConfig);
    notify(`已成功导入快照（${snapshot.enabledRuleIds.length} 条启用规则）`, 'success');
  };

  const handleOpenLayerRules = (layer: BlockingLayer) => {
    setLayerFilter(layer);
    setActiveView('rules');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AppShell
      activeView={activeView}
      onNavigate={handleNavigate}
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
      enabledCount={enabledRules.length}
      totalCount={allRules.length}
      mitmHostCount={mitmHostCount}
    >
      {activeView === 'overview' && (
        <OverviewView
          allRules={allRules}
          enabledRules={enabledRules}
          mitmHostCount={mitmHostCount}
          mobileConfigBytes={mobileConfigBytes}
          surgeModuleBytes={surgeModuleBytes}
          onNavigate={handleNavigate}
          onApplyPreset={handleApplyPreset}
          onOpenLayerRules={handleOpenLayerRules}
        />
      )}

      {activeView === 'rules' && (
        <RulesView
          allRules={allRules}
          enabledIdSet={enabledIdSet}
          layerFilter={layerFilter}
          onLayerFilterChange={setLayerFilter}
          onToggleRule={handleToggleRule}
          onBulkToggle={handleBulkToggle}
          onSaveCustomRule={handleSaveCustomRule}
          onDeleteCustomRule={handleDeleteCustomRule}
          onResetDefaults={handleResetDefaults}
        />
      )}

      {activeView === 'test' && (
        <TestLabView
          enabledRules={enabledRules}
          onQuickAddDomainRule={handleQuickAddDomainRule}
        />
      )}

      {activeView === 'export' && (
        <ExportView
          enabledRules={enabledRules}
          allEnabledIds={enabledRuleIds}
          customRules={customRules}
          dnsConfig={dnsConfig}
          onUpdateDnsConfig={setDnsConfig}
          onImportSnapshot={handleImportSnapshot}
          onNotify={notify}
        />
      )}

      {activeView === 'guide' && <GuideView onNavigate={handleNavigate} />}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}
