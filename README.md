# 净启 ClearStart

[![CI](https://github.com/NPLMSHJTR/ClearStart-iOS/actions/workflows/ci.yml/badge.svg)](https://github.com/NPLMSHJTR/ClearStart-iOS/actions/workflows/ci.yml) [![Pages](https://github.com/NPLMSHJTR/ClearStart-iOS/actions/workflows/pages.yml/badge.svg)](https://nplmshjtr.github.io/ClearStart-iOS/)

🌐 **在线工作台（纯前端离线可用，零后端）**：https://nplmshjtr.github.io/ClearStart-iOS/

面向 iOS 的**源头阻断式**去开屏与跳转广告配置工作台。

它不采用“等广告加载出来再自动点击跳过”的妥协方式，而是在 **DNS 解析层、HTTP/HTTPS 请求层与 Safari 渲染层**直接制止开屏与跳转广告发生，做到零闪现、极小体积、近乎零额外耗电，并可一键导出真正适用于 iOS 真机的配置文件。

---

## 为什么选择源头阻断

| 方案 | 工作原理 | 额外内存与后台 | 耗电表现 | 是否闪现广告 | 证书要求 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **L1 系统加密 DNS 描述文件** | 解析阶段直接返回 `NXDOMAIN` | 0 MB · 无常驻后台 | 近乎零额外耗电 | 无闪现，连接未建立 | 不需要 |
| **L2 HTTP/HTTPS 重写模块** | 返回 `{}` 空字典或 `200` 空响应 | 极低 · 无重型 JS 引擎 | 极低，按域名触发 | 无闪现，直达首页 | 需信任本机自签证书 |
| **L3 Safari 内容拦截规则** | WebKit 编译级阻断脚本与隐藏元素 | 由浏览器内核托管 | 零额外耗电 | 无弹窗与强跳浮层 | 不需要 |
| 截图识别 / 自动点击跳过 | 先渲染广告再模拟点击 | 高（持续监听） | 明显增加耗电与发热 | 仍会闪现开屏与音效 | 不需要 |

---

## 核心功能

- **三层源头阻断体系**
  - **L1 加密 DNS（`.mobileconfig`）**：基于 iOS 14+ 原生 `com.apple.dnsSettings.managed`（DoH / DoT），支持 AdGuard DNS、NextDNS、Control D 及自建服务器，可自定义 UUID 与 Wi-Fi/蜂窝网络 `OnDemandRules`。
  - **L2 HTTP/HTTPS 重写模块**：针对开屏接口与主业务同域名的 App，使用精准路径匹配 + `reject-dict` 空字典响应，防止硬断网造成的白屏等待或重试耗电。
  - **L3 Safari 内容拦截器**：导出标准 Apple Content Blocker JSON，从渲染树直接屏蔽“打开 App 继续阅读”浮层、网页全屏开屏弹窗与广告脚本。
- **规则库与适配目录**
  - 内置广告联盟 SDK（穿山甲、优量汇、百度百青藤、快手联盟、Sigmob、TopOn、Tanx）、主流 App 开屏接口、摇一摇/电商强跳中转域名及 Safari 遮罩规则。
  - 支持关键词检索、层级/分类/状态组合筛选、批量开关、预设包一键切换，以及带正则/域名校验的**自定义规则增删改**。
- **拦截测试实验室**
  - 输入任意域名或完整 HTTP/HTTPS 请求，实时用当前启用规则集匹配验证，展示命中的规则、生效拦截层与模拟响应。
  - 内置冷启动并排对比演示，直观展示未阻断 vs 源头阻断的加载时序差异。
- **配置导出与快照备份**
  - 实时编译并支持一键复制或下载 8 种真实 iOS 配置文件。
  - 支持导出/导入 JSON 规则快照，方便多设备备份与迁移。
- **隐私优先与零后端依赖**
  - 所有规则状态、自定义规则、DNS 配置与主题偏好仅存储在浏览器本地 `localStorage`，不收集数据、无需登录账号。

---

## 支持导出的格式

| 格式 | 文件名 | 说明 |
| :--- | :--- | :--- |
| iOS 原生加密 DNS | `clearstart-ios-dns.mobileconfig` | 无需代理工具，直接在 iOS 系统设置安装 |
| Surge 模块 | `clearstart-surge.sgmodule` | 支持 `[Rule]`、`[URL Rewrite]`、`[MITM]` |
| Loon 插件 | `clearstart-loon.plugin` | 支持 `reject-dict` 空字典防白屏 |
| Quantumult X 片段 | `clearstart-qx.snippet` | 包含 `[filter_local]`、`[rewrite_local]`、`[mitm]` |
| Shadowrocket 模块 | `clearstart-shadowrocket.sgmodule` | 兼容小火箭模块化导入 |
| Egern 模块 | `clearstart-egern.yaml` | 标准 YAML 规则、空响应重写与 MITM |
| Stash 覆写 | `clearstart-stash.stoverride` | 兼容 Clash 内核 Stash 覆写格式 |
| Safari 拦截规则 | `clearstart-safari-blocker.json` | 符合 Apple Content Blocker 标准 JSON |

---

## 在 iPhone 上如何使用

1. 使用 iPhone Safari 打开部署后的页面，在「规则库」选择预设方案或按需微调规则。
2. 前往「导出配置」选择适合你的格式：
   - **不装任何代理 App**：选择 `.mobileconfig`（推荐 AdGuard DNS 或填写你的 NextDNS 专属 ID），下载后前往 **设置 → 通用 → VPN 与设备管理 → DNS** 安装并启用。
   - **使用 Surge / Loon / 圈 X / 小火箭 / Egern / Stash**：下载对应模块并导入客户端，开启 MITM 并信任自签根证书（模块仅解密必要的开屏接口域名）。
   - **网页端去浮层**：下载 `clearstart-safari-blocker.json` 并导入支持自定义列表的 Safari 内容拦截扩展。
3. **关于首次仍闪出旧开屏**：绝大多数 App 会把开屏素材缓存在手机本地沙盒。规则生效后，请彻底划掉后台 App 重启 1–2 次（或清理该 App 缓存）即可。

> **关于 iOS 权限的客观说明**：受 iOS 沙盒机制限制，网页或普通 App 无法直接拦截其他应用的网络请求；本工具负责规则管理、校验、测试与标准配置编译，实际的系统级拦截由 iOS 原生加密 DNS 或代理客户端的 Network Extension 完成。

---

## 本地开发与构建

环境要求：Node.js 18+（支持 npm 或 bun）。

```bash
# 安装依赖
npm install

# 启动本地开发服务（默认 http://localhost:3000）
npm run dev

# 类型检查
npm run lint

# 运行编译器与匹配引擎单元测试
npm test

# 构建生产包（输出至 dist/）
npm run build

# 本地预览生产构建
npm run preview
```

---

## 项目结构

```text
├── index.html                  # 页面入口、元信息与字体加载
├── src/
│   ├── App.tsx                 # 状态协调、本地持久化与视图切换
│   ├── index.css               # Tailwind v4 样式与浅/深色主题配置
│   ├── types.ts                # 规则、DNS 配置、导出格式与快照类型定义
│   ├── data/
│   │   └── rules.ts            # 内置规则目录、DNS 预设与测试样本
│   ├── lib/
│   │   ├── compilers.ts        # 8 种 iOS 配置文件真实编译器
│   │   ├── matcher.ts          # 域名 / 后缀 / 正则实时匹配引擎
│   │   └── storage.ts          # localStorage 读写、快照校验与文件下载
│   └── components/
│       ├── AppShell.tsx        # 响应式导航外壳（桌面侧栏 / 移动底栏）
│       ├── OverviewView.tsx    # 总览、实时指标、预设切换与方案对比
│       ├── RulesView.tsx       # 规则搜索筛选、批量操作与开关列表
│       ├── RuleEditorModal.tsx # 自定义规则新增与编辑弹窗（含校验）
│       ├── TestLabView.tsx     # 实时请求测试与冷启动对比演示
│       ├── ExportView.tsx      # 配置编译预览、DNS 参数与安装步骤
│       ├── GuideView.tsx       # 缓存清理、空字典原理与避坑指南
│       └── Toast.tsx           # 轻量操作反馈提示
├── .github/ISSUE_TEMPLATE/     # 规则提交与问题反馈模板
├── CONTRIBUTING.md             # 贡献与规则编写规范
└── LICENSE                     # MIT 开源许可证
```

---

## 参与贡献

欢迎通过 Issue 或 Pull Request 补充新的开屏/跳转拦截规则、修正误伤域名或完善多客户端语法兼容。详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 免责声明

本项目内置的域名与正则规则仅用于网络调试、隐私保护与个人学习研究，请遵守所在地区的法律法规及各应用服务条款。若某条规则影响目标应用的正常功能，请在规则库中单独关闭或提交反馈。

## 许可证

基于 [MIT License](./LICENSE) 开源。
