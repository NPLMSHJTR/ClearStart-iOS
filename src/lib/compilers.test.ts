import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILTIN_RULES, DNS_PRESETS } from '../data/rules';
import type { BlockingRule, DnsConfig } from '../types';
import { compileConfig, formatBytes, getActiveMitmHosts, getUtf8ByteSize } from './compilers';
import { matchRequestAgainstRules } from './matcher';

const sampleDnsConfig: DnsConfig = {
  presetId: 'adguard-doh',
  protocol: 'HTTPS',
  displayName: 'ClearStart <Test> & "DNS"',
  organization: "ClearStart 'Lab'",
  serverUrl: 'https://dns.adguard-dns.com/dns-query',
  serverName: 'dns.adguard-dns.com',
  serverAddressesText: '94.140.14.14, 94.140.15.15',
  blockCellularBypass: true,
  rootUuid: '11111111-1111-4111-8111-111111111111',
  payloadUuid: '22222222-2222-4222-8222-222222222222',
};

const sampleRules: BlockingRule[] = [
  {
    id: 'dns-suffix-test',
    name: 'Test SDK Suffix',
    category: 'sdk',
    layer: 'dns',
    matchType: 'domain_suffix',
    pattern: 'pangle.io',
    action: 'reject',
    requiresMitm: false,
    appLabel: 'TestSDK',
    risk: 'low',
    note: 'unit test rule',
    defaultEnabled: true,
  },
  {
    id: 'dns-exact-test',
    name: 'Test Exact Domain',
    category: 'sdk',
    layer: 'dns',
    matchType: 'domain',
    pattern: 'mi.gdt.qq.com',
    action: 'reject',
    requiresMitm: false,
    appLabel: 'GDT',
    risk: 'low',
    note: 'unit test exact domain',
    defaultEnabled: true,
  },
  {
    id: 'rewrite-test',
    name: 'Test Splash Rewrite',
    category: 'app',
    layer: 'rewrite',
    matchType: 'regex',
    pattern: '^https?:\\/\\/api\\.example\\.com\\/v1\\/splash\\/ad',
    action: 'reject-dict',
    mitmHost: 'api.example.com',
    requiresMitm: true,
    appLabel: 'ExampleApp',
    risk: 'low',
    note: 'unit test rewrite',
    defaultEnabled: true,
  },
  {
    id: 'safari-css-test',
    name: 'Test Safari CSS Hide',
    category: 'safari',
    layer: 'safari',
    matchType: 'css',
    pattern: '.open-app-banner, #splash-overlay',
    action: 'css-hide',
    requiresMitm: false,
    appLabel: 'Safari',
    risk: 'low',
    note: 'unit test css',
    defaultEnabled: true,
  },
];

test('BUILTIN_RULES have unique IDs and valid regular expressions', () => {
  assert.ok(BUILTIN_RULES.length >= 10, 'expected built-in rules');
  assert.ok(DNS_PRESETS.length >= 2, 'expected DNS presets');
  const ids = new Set<string>();
  for (const r of BUILTIN_RULES) {
    assert.ok(!ids.has(r.id), `duplicate rule id: ${r.id}`);
    ids.add(r.id);
    if (r.matchType === 'regex') {
      assert.doesNotThrow(() => new RegExp(r.pattern, 'i'), `invalid regex in ${r.id}`);
    }
  }
});

test('compileConfig(mobileconfig) emits valid escaped Apple plist XML for DoH & DoT', () => {
  const dohXml = compileConfig('mobileconfig', sampleRules, sampleDnsConfig);
  assert.match(dohXml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.ok(dohXml.includes('<string>HTTPS</string>'));
  assert.ok(dohXml.includes('ClearStart &lt;Test&gt; &amp; &quot;DNS&quot;'), 'XML chars must be escaped');
  assert.ok(dohXml.includes('<key>OnDemandRules</key>'));
  assert.ok(dohXml.includes('94.140.14.14'));

  const dotXml = compileConfig('mobileconfig', sampleRules, {
    ...sampleDnsConfig,
    protocol: 'TLS',
    blockCellularBypass: false,
  });
  assert.ok(dotXml.includes('<string>TLS</string>'));
  assert.ok(dotXml.includes('<key>ServerName</key>'));
  assert.ok(!dotXml.includes('<key>OnDemandRules</key>'));
});

test('compileConfig produces valid outputs for all 8 iOS export targets', () => {
  const targets = [
    'mobileconfig',
    'surge',
    'loon',
    'qx',
    'shadowrocket',
    'egern',
    'stash',
    'safari',
  ] as const;

  for (const target of targets) {
    const out = compileConfig(target, sampleRules, sampleDnsConfig);
    assert.ok(out.trim().length > 20, `${target} output should be non-empty`);
    assert.ok(getUtf8ByteSize(out) >= out.length);
  }

  const surge = compileConfig('surge', sampleRules, sampleDnsConfig);
  assert.ok(surge.includes('[Rule]'));
  assert.ok(surge.includes('DOMAIN-SUFFIX,pangle.io,REJECT'));
  assert.ok(surge.includes('[URL Rewrite]'));
  assert.ok(surge.includes('reject-dict'));
  assert.ok(surge.includes('[MITM]'));
  assert.deepEqual(getActiveMitmHosts(sampleRules), ['api.example.com']);

  const qx = compileConfig('qx', sampleRules, sampleDnsConfig);
  assert.ok(qx.includes('url reject-dict'));

  const safariJson = compileConfig('safari', sampleRules, sampleDnsConfig);
  const parsed = JSON.parse(safariJson) as Array<{ trigger: Record<string, string>; action: Record<string, string> }>;
  assert.ok(Array.isArray(parsed) && parsed.length >= 3);
  assert.ok(parsed.some((e) => e.action.type === 'css-display-none' && e.action.selector.includes('.open-app-banner')));
  assert.ok(parsed.some((e) => e.action.type === 'block' && e.trigger['url-filter'].includes('pangle\\.io')));
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
});

test('matchRequestAgainstRules matches domain, suffix, regex, and respects layer priority', () => {
  const exact = matchRequestAgainstRules('https://mi.gdt.qq.com/splash', sampleRules);
  assert.equal(exact.matched, true);
  assert.equal(exact.effectiveLayer, 'dns');

  const sub = matchRequestAgainstRules('ad.pangle.io', sampleRules);
  assert.equal(sub.matched, true);
  assert.equal(sub.primaryRule?.id, 'dns-suffix-test');

  const unrelated = matchRequestAgainstRules('notpangle.io', sampleRules);
  assert.equal(unrelated.matched, false);

  const rewrite = matchRequestAgainstRules('https://api.example.com/v1/splash/ad?os=ios', sampleRules);
  assert.equal(rewrite.matched, true);
  assert.equal(rewrite.effectiveLayer, 'rewrite');

  const empty = matchRequestAgainstRules('   ', sampleRules);
  assert.equal(empty.matched, false);
});
