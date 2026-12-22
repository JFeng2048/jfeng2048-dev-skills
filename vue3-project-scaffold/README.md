# Vue 3 项目搭建与维护

一个独立的 Vue 3 + TypeScript 前端技能。可以从空目录、现有页面、设计稿、PRD、接口文档中的任一项开始。无需配套技能。不预置行业、业务实体、账号体系、权限名或接口返回格式。

## 安装

```bash
npx skills add JFeng2048/jfeng2048-dev-skills/vue3-project-scaffold -a codex
```

追加 `-g` 可安装到用户级。在本地仓库根目录也可以执行 `npx skills add ./vue3-project-scaffold -a codex`。

## 按当前需求使用

以下请求彼此独立，可以直接选择一条。

```text
$vue3-project-scaffold 根据附件设计稿先搭页面，保留既有视觉语言，拆分独立交互区域。这次不对接接口。
```

```text
$vue3-project-scaffold 基于当前页面和字段建立可编辑的 Mock 原型，支持分页与重置。打开评审面板并生成可静态托管的包。
```

```text
$vue3-project-scaffold 根据现有表单和请求整理 OpenAPI 草案，与我提供的接口文件比较。只输出差异、影响和建议。
```

```text
$vue3-project-scaffold 继续开发已有工程，保留路由与业务行为，复用现有组件，抽离过大的 View 并补齐回归测试。
```

## 数据与发布

| 用途 | 开发 | 构建 | 产物 |
| --- | --- | --- | --- |
| 真实接口 | `pnpm dev` | `pnpm build` | dist/ |
| 预发布环境，真实接口 | 按环境设置前缀 | `pnpm build:staging` | dist-staging/ |
| 本地演示或静态原型 | `pnpm dev:mock` | `pnpm build:mock` | dist-mock/ |

正常命令使用 `VITE_API_BASE_URL`，默认前缀为 /api。模拟版本单独启动，禁止混合来源或请求失败后回退。未对接服务时先做可交互页面，再按实际需求定义数据。已有真实服务时可以跳过整个模拟目录。

在生成项目的 `.env.mock.local` 按需设置以下选项。修改后重启或重新构建。

```dotenv
MOCK_REVIEW=true
MOCK_STORAGE=memory
MOCK_SCENARIO=success
```

- **评审面板**默认关闭。开启后可切换场景、语言、主题、延迟，重置演示数据、查看页面清单及 `/__design-system`。项目定义了模拟角色时才显示角色选择。公开发包前按需关闭面板。
- **数据存储**支持 memory、session、local。浏览器存储按项目、资源和版本隔离。只使用可公开的脱敏数据。内存模式不保证跨刷新或重启保留。
- **响应场景**支持 success、empty、slow、error。基础首页只演示本地组件交互，不连接业务 API。场景只影响已注册的请求。
- **模拟接口**由 [资源工厂](assets/templates/project/mock/resource.ts) 和 [路由注册表](assets/templates/project/mock/routes.ts) 提供。按需求注入键、写入、校验、筛选、排序、权限与响应映射。可直接写自定义处理器，无需套用 CRUD。
- **静态托管**只上传 dist-mock/ 内的文件。使用 HTTP(S) 访问，支持子目录和 Hash 路由。`pnpm preview:mock` 预览已有产物。真实联调后清理 mock/、评审样式、模拟命令和对应配置。详见 [数据来源与联调](references/integration.md)。

## 持续维护

[基础模板](assets/templates/project/) 使用 Vue 3、TypeScript、Vite、Vue Router、Pinia、Vue I18n 和 SCSS。模板只提供可替换的布局预览，UI 库和业务内容由项目决定。

| 项目文件 | 用途 |
| --- | --- |
| [AGENTS.md](assets/templates/project/AGENTS.md.tmpl) | 记录组件归属、样式和持续检查规则 |
| [DESIGN.md](assets/templates/project/DESIGN.md) | 保存视觉选择，引用 SCSS 变量 |
| [docs/components.md](assets/templates/project/docs/components.md) | 查找可复用组件、输入输出与使用边界 |
| [docs/project-status.md](assets/templates/project/docs/project-status.md) | 记录实际进度、待确认问题和验证证据 |
| [docs/api/ 生成规则](references/contracts.md) | 按需起草 OpenAPI、整理需求、错误码、联调状态和字段差异 |

业务区域在 View 旁拆分，同一领域跨页面复用时提升到 features，通用能力放 components 或 composables。组件样式通过 `<style scoped lang="scss" src="@/assets/style/views/home/home.scss"></style>` 单独引用。详见 [组件与样式](references/architecture.md) 和 [视觉规范](references/visual-design.md)。

## 手动试跑

使用符合 [package.json](assets/templates/project/package.json) 引擎要求的 Node.js 和 pnpm。在本技能目录下运行以下命令（macOS / Linux）。

```bash
demo_dir="$(mktemp -d)"
echo "$demo_dir"
cp -R assets/templates/project/. "$demo_dir/"
cd "$demo_dir"
mv AGENTS.md.tmpl AGENTS.md
mv gitignore.tmpl .gitignore
pnpm install
pnpm check
pnpm dev
```

关闭同一项目的运行服务后执行浏览器检查。已安装 Chrome 时可用 `PW_CHANNEL=chrome` 替代下载 Chromium。

```bash
pnpm exec playwright install chromium
pnpm test:e2e
MOCK_REVIEW=true pnpm test:mock
```

[质量检查](references/verification.md) 包含样式、类型、语言键、构建依赖、桌面与手机交互。公共组件超过 150 行、页面超过 200 行预警，职责决定实际拆分。可选的 [组合式函数与格式化](references/reuse.md)、[视觉回归、可访问性、Docker、Nginx 和 CI](references/deployment.md) 按需引入。仅需基础项目时不用复制 optional/。
