# Vue 3 项目搭建与维护

一个独立的 Vue 3 + TypeScript 前端技能，默认按需使用 Ant Design Vue 和 Ant Design Icons Vue。可以从空目录、现有页面、设计稿、PRD、接口文档中的任一项开始。无需配套技能。不预置行业、业务实体、账号体系、权限名或接口返回格式。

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
$vue3-project-scaffold 基于当前页面和接口契约完成列表、分页和编辑。只模拟未接通的接口，页面保持正式产品体验，并生成可静态托管的包。
```

```text
$vue3-project-scaffold 根据现有表单和请求整理 OpenAPI 草案，与我提供的接口文件比较。只输出差异、影响和建议。
```

```text
$vue3-project-scaffold 继续开发已有工程，保留路由与业务行为，复用现有组件，抽离过大的 View 并补齐回归测试。
```

## 数据与发布

**只用 `pnpm dev` 启动。** 同一页面可以同时展示真实数据和 Mock 数据。每个接口按 HTTP 方法和路径独立决定来源，默认请求真实后端。真实请求出错时直接显示错误，绝不回退到 Mock。

例如，同一路径的查询和创建在不同时间上线时，按以下步骤交接。路径仅用于说明。

| 阶段 | `GET /items` | `POST /items` | 本次改动 |
| --- | --- | --- | --- |
| 先搭页面 | 暂不请求 | 暂不请求 | 完成布局、交互和状态 |
| 需要演示 | Mock | Mock | 只登记这两个操作 |
| 查询接口接通 | 真实 | Mock | 移除 GET 的注册、处理器和专属数据，保留 POST 使用的数据 |
| 创建接口接通 | 真实 | 真实 | 移除 POST 的 Mock。全项目没有其他模拟接口时删除 `mock/` |

### 按接口登记

业务代码从 `@/api/<模块>` 调用请求函数。API 模块使用 `@/http` 提供的共享客户端。只有 [路由清单](assets/templates/project/mock/routes.ts) 登记的操作会在浏览器内处理。路由键相对于 `VITE_API_BASE_URL`，默认前缀为 `/api`。例如只剩创建操作未接通时，清单中只需登记这一项。

```ts
routes.set('POST /items', createItem)
```

此时 `GET /api/items?page=2` 直接访问后端，`POST /api/items` 调用项目自己的 `createItem` 模拟处理器。使用 [资源工厂](assets/templates/project/mock/resource.ts) 时，显式指定 `operations: ['create']`。接口接通时删除对应操作，不等待其他接口，也不用修改页面或切换环境。

### 开发、测试和生产环境

生成的项目根目录包含三份环境配置。每份文件都定义 `VITE_API_BASE_URL`，分别对应各自的服务地址。

| 环境 | 配置文件 | 命令 | 输出 |
| --- | --- | --- | --- |
| 开发 | [`.env.development`](assets/templates/project/.env.development) | `pnpm dev` | 本地开发服务 |
| 测试 | [`.env.test`](assets/templates/project/.env.test) | `pnpm build:test` | `dist-test/` |
| 生产 | [`.env.production`](assets/templates/project/.env.production) | `pnpm build` | `dist/` |

没有提供服务地址时，三份配置默认使用同源 `/api`。跨域部署时把对应文件的值改为该环境的完整 API 地址。需要本机覆盖时可使用 `.env.development.local` 等文件，Git 会忽略本地覆盖文件。所有 `VITE_` 变量都可能出现在浏览器里，请勿写入密钥。

修改配置后重启开发服务或重新构建。Vitest 和 Playwright 都使用测试环境。运行 `pnpm preview --outDir dist-test` 预览测试包，运行 `pnpm preview` 预览生产包。预览直接使用构建时写入的配置。

开发和构建共用同一份接口清单。**剩余 Mock 数据会随构建公开，未登记的写操作会请求真实服务。** 发布前核对清单和目标地址。无后端演示需要登记所有演示操作，使用可公开的脱敏数据。相对路径静态托管可用 `pnpm build --base ./`，配合 Hash 路由。详见 [数据来源与联调](references/integration.md)。

### 界面与数据来源隔离

Mock 只模拟 API 响应。无论接口处于哪个阶段，使用同一套页面、导航、组件、按钮、文案和错误提示。界面不显示数据来源，也不提供专用的场景、身份或数据重置入口。联调状态记录在工程文档里。

需要测试空数据、慢响应和异常时，可在开发配置中使用 `MOCK_SCENARIO`。模拟存储可通过 `MOCK_STORAGE` 选择 memory、session、local。两者都只作用于已登记的处理器。

## 生成项目的目录和职责

以下用 `user` 演示模块命名。只有实际需要网络请求、跨页共享状态或模拟接口时才创建对应目录，简单 Store 只需一个入口文件。

```text
src/
├── App.vue                         # ConfigProvider 统一组件语言和主题
├── api/
│   └── user/
│       ├── index.ts                # 封装请求、转换结果、统一导出函数和类型
│       └── types.ts                # 路径参数、查询参数、请求体与响应 DTO
├── http/
│   ├── index.ts                    # 共享 HTTP 客户端
│   ├── client.ts                   # Axios 实例、地址和超时
│   ├── interceptors.ts             # 语言与统一错误处理
│   ├── error.ts                    # 取消、超时、网络及 HTTP 失败
│   └── types.ts                    # 通用传输类型
├── stores/
│   └── user/
│       ├── index.ts                # Pinia Setup Store 和公共入口
│       ├── types.ts                # 按需定义内部状态，复用 API 契约
│       ├── state.ts                # 按需拆分初始状态工厂
│       ├── getters.ts              # 按需拆分派生状态
│       ├── actions.ts              # 按需拆分异步操作与状态变更
│       └── persistence.ts          # 按需保存允许持久化的字段
├── components/                     # 公共组件
├── layouts/                        # 页面布局
├── views/                          # 路由入口及页面私有组件、组合式函数
├── features/                       # 按需共享业务能力
├── composables/                    # 通用组合式函数
├── assets/style/                   # 集中的 SCSS 和设计变量
├── locales/                        # 多语言文案
├── router/                         # 路由与守卫
└── main.ts                         # 初始化 Vue、Pinia、语言和路由
mock/                               # 仅未接通操作的 API 适配、数据和测试
tests/                              # 单元、组件、浏览器测试和测试数据
```

### API 和 Store 如何扩展

API 统一从模块入口使用，例如 `import { getUser, type UserResponse } from '@/api/user'`。复杂操作可以在同目录拆文件，外部导入路径保持不变。类型文件统一使用 **`types.ts`**。参考 [API 模板](assets/patterns/api/module/) 和 [分包规则](references/modules.md)。

Pinia 按状态职责和生命周期分包。登录会话、权限、偏好等状态可分别维护。单页筛选、弹窗、表单和分页留在组件、路由或 Composable。Store 较大时先拆独立职责，再按需提取包内文件。[Store 模板](assets/patterns/stores/module/) 展示了共享选择、取消在途请求和释放状态。

| 文件 | 建议复核行数 |
| --- | --- |
| 公共组件、Store、API 请求 | 150 |
| View、业务组件、Composable、API 类型、SCSS | 200 |

ESLint 提醒检查 TypeScript 与 Vue 文件规模，SCSS 按职责人工复核。依赖检查限制越层导入，Vitest 检查模块入口与契约文件。

## UI 与交互体验

默认通过 [ConfigProvider](assets/templates/project/src/App.vue) 同步语言、强调色和控件圆角，按需引入组件和图标。首次加载使用骨架或局部进度，刷新保留同一范围的内容。无数据、无搜索结果、无权限和可重试失败应分别呈现。可选的 [AsyncContent](assets/templates/optional/src/components/common/AsyncContent.vue) 提供局部反馈与重试入口。

搜索支持键盘提交与重置。表单校验定位错误，提交防重，失败保留输入。危险操作先确认，弹窗关闭恢复焦点。浏览器测试覆盖 320、375、768、1024、1280、1440、1920 像素宽度。详见 [UI/UX 规则](references/ui-ux.md)。

## 长文本与表格布局

长名称不能盖住下一列的图标、状态或按钮。紧凑列表里，名称在剩余宽度内单行省略，用户可通过详情入口或展开操作查看全文。需要逐字阅读的内容允许换行，行高随内容增长。窄屏放不下所有列时，仅表格区域横向滚动或改用分行布局。

模板在 [长文本样式](assets/templates/project/src/assets/style/base/_text-layout.scss) 中提供四个按需使用的类。图标和名称由 `.cell-label` 分配空间，`.text-ellipsis` 只省略文字，`.text-wrap` 处理可换行内容，`.table-scroll` 约束原生表格。组件库表格按实际 DOM 适配，详见 [布局规则](references/architecture.md#长文本布局)。

`pnpm test:e2e` 在桌面和手机视口运行 [长文本回归测试](assets/templates/project/tests/e2e/text-overflow.spec.ts)，检查单元格边界、图标宽度、键盘展开、点击收起和按钮可操作性。生成业务页面时还要用真实组件做同样的检查。

## 持续维护

[基础模板](assets/templates/project/) 使用 Vue 3、TypeScript、Vite、Vue Router、Pinia、Vue I18n 和 SCSS。模板提供可替换的布局设置页，按项目需求替换业务内容。明确指定其他 UI 库时使用项目选型。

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
```

[质量检查](references/verification.md) 包含样式、类型、语言键、构建依赖、桌面与手机交互。公共组件超过 150 行、页面超过 200 行预警，职责决定实际拆分。可选的 [组合式函数与格式化](references/reuse.md)、[视觉回归、可访问性、Docker、Nginx 和 CI](references/deployment.md) 按需引入。仅需基础项目时不用复制 optional/。
