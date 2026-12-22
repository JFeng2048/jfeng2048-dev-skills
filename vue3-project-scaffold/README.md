# Vue 3 项目搭建与组件化开发

从需求、PRD、HTML 原型、设计稿或接口文档搭建 Vue 3 前端。也可以在已有项目里新增一个页面，或把过大的 Vue 文件逐步拆开。技能会把开发约定写进**目标项目根目录的 AGENTS.md**，方便后续会话沿用。

## 安装与第一次使用

在目标项目目录安装到 Codex。需要在所有项目使用时追加 `-g`。

```bash
npx skills add JFeng2048/jfeng2048-dev-skills/vue3-project-scaffold -a codex
```

已有本仓库的本地副本时，也可在仓库根目录执行 `npx skills add ./vue3-project-scaffold -a codex`。技能可以独立安装，无需另装 frontend-design 或下载 huashu-design 的素材。

### 新建官网

```text
$vue3-project-scaffold 在 ./site 创建一个独立装帧工作室的双语官网。
访客可以填写书名、选择书布颜色并实时预览封面。
使用快速模式，跑通桌面和手机上的核心交互。
```

快速模式适合已有原型、业务后台或想直接看到运行效果的项目。品牌方向未定时，可以要求「先展示三版首屏和关键交互，等我选定再实现」。[视觉设计说明](references/visual-design.md) 介绍如何确定内容层次、字体、配色、布局和交互。

### 先做原型，再接后端

**默认开发和构建都走真实接口。** 需要展示原型时，显式使用带 `:mock` 的命令。两种版本各用一个数据源，真实接口失败时会显示错误。

| 用途 | 开发 | 打包 | 本地预览 | 发布目录 |
| --- | --- | --- | --- | --- |
| 正式站点 | `pnpm dev` | `pnpm build` | `pnpm preview` | `dist/` |
| 无后端原型 | `pnpm dev:mock` | `pnpm build:mock` | `pnpm preview:mock` | `dist-mock/` |

可以分三次提出需求，前一步的产物保留在项目里。

| 阶段 | 给技能的指令示例 |
| --- | --- |
| 页面 | 先搭订单管理页，拆出筛选、结果列表和详情弹窗。后端还没好，这次先看布局和交互。 |
| 演示 | 继续上次的订单页，在根目录 mock/ 加入可演示的数据，支持状态筛选、分页、编辑后重查和空列表。 |
| 联调 | 读取最新的 OpenAPI，对齐订单字段和错误响应。验证真实接口后删除已接通的 Mock，保留测试。 |

没有后端的动态项目使用独立的 [mock/](assets/templates/project/mock/) 目录。模板中 `GET /api/cloths` 返回书布目录，页面通过 [业务 API](assets/templates/project/src/api/cloths.ts) 请求它。正常演示返回三种书布。要复现其他状态，在项目根目录的 `.env.mock.local` 写入以下设置并重启演示进程。

```dotenv
MOCK_SCENARIO=empty
```

可选值为 `success`、`empty`、`slow`、`error`。未注册接口返回 404，模拟服务不向后端转发。测试使用独立的 `tests/testdata/`，应用运行时不读取它。

### 发布无需后端的静态原型

在生成的 Vue 项目根目录运行以下命令。

```bash
pnpm build:mock
pnpm preview:mock
```

把 **`dist-mock/` 里的全部文件** 上传到静态托管目录，通过 HTTP(S) 访问即可。原型包使用相对路径和 Hash 路由，支持子目录部署。服务器只需要提供静态文件，无需运行 Node.js 或后端 API。直接双击 HTML 文件可能受浏览器模块加载限制。

开发服务器和静态包共用一套路由与数据。打包后由浏览器处理请求，内存中的编辑刷新后重置。修改 `MOCK_SCENARIO` 或示例数据后需要重新打包。**包内数据对访问者可见**，只使用虚构或脱敏资料。发布前可运行 `pnpm test:mock` 自动重建并验证桌面与手机交互，已有 Chrome 时可使用 `PW_CHANNEL=chrome pnpm test:mock`。

### 对接后台

```text
$vue3-project-scaffold 读取 docs/swagger.json，在现有 Vue 项目新增员工管理页。
支持按部门和状态筛选、翻页、编辑、失败重试及无权限提示。
沿用现有登录和国际化，复用分页组件，并为接口错误和空结果增加测试。
```

后端响应结构以实际契约为准。支持按 [接口约定](references/integration.md) 适配 Go 五位业务码或 FastAPI 响应。默认使用同源 `/api`。跨域联调时在目标项目的 `.env.local` 配置真实前缀，例如 `VITE_API_BASE_URL=http://localhost:8080/api`，确认后端允许该来源，再执行 `pnpm dev`。

真实接口已具备的项目直接省去 Mock。原型完成联调后移除对应处理器和数据，最后一个接口接通时移除 `mock/`、所有以 `:mock` 结尾的命令及临时环境配置。重新运行检查即可。正式构建不加载模拟服务。

### 重构已有页面

```text
$vue3-project-scaffold 拆分 src/views/order/OrderView.vue。
先补行为测试，保留 URL 和 API 契约。提取筛选、列表和编辑区域，
迁移样式并把新增约定合并进已有 AGENTS.md。
```

## 项目如何组织

[项目模板](assets/templates/project/) 使用 Vue 3、TypeScript、Vite、Vue Router、Pinia、Vue I18n 和 SCSS。模板中的「纸间」是可交互示例，生成特定产品时会按需求替换内容和视觉。组件库与接口接入按项目选择。

| 位置 | 职责 |
| --- | --- |
| `src/views/<业务>/` | 路由入口组合各区域，私有组件和组合式函数就近维护 |
| `src/features/<业务>/` | 多个页面共用的业务组件、校验与逻辑 |
| `src/components/` | 不依赖具体业务的公共组件 |
| `src/assets/style/` | 统一存放自有样式、设计变量、主题和第三方样式覆盖 |
| `src/http/`、`src/api/` | 统一 HTTP 客户端与业务接口，隔离后端数据格式 |
| `mock/` | 为本地演示和静态原型共用模拟响应，联调后可整体移除 |
| `tests/` | 单元、组件、浏览器测试和 JSON 用例数据 |

查看 [HomeView](assets/templates/project/src/views/home/HomeView.vue)、[通用选项组件](assets/templates/project/src/components/base/ChoiceGroup.vue) 和 [封面逻辑](assets/templates/project/src/views/home/composables/useCover.ts) 可以看到三层分工。新增页面时先查已有能力，再确定每个组件的复用范围。无需给简单页面预建空目录。

## 样式与持续检查

组件内只引用外部样式。以下写法保留 scoped 隔离，样式正文位于 [home.scss](assets/templates/project/src/assets/style/views/home/home.scss)。

```vue
<style scoped lang="scss" src="@/assets/style/views/home/home.scss"></style>
```

[AGENTS.md 模板](assets/templates/project/AGENTS.md.tmpl) 记录后续开发的规则。ESLint 拦截 SFC 内嵌样式、静态内联样式、错误引用路径和公共组件对页面的直接依赖，并检查路由 View 中的原生对话框。公共组件超过 150 行、页面及业务代码超过 200 行会预警。Stylelint 检查 SCSS，Vitest 检查样式目录，并防止多个组件重复引用同一份组件样式。共享样式可提取为变量或 mixin。是否需要拆分仍按职责判断。

## 手动试跑模板

在本技能目录内执行以下命令。需要符合 [package.json](assets/templates/project/package.json) 中 engines 的 Node.js 和 pnpm。以下示例适用于 macOS 或 Linux，临时目录会打印到终端。

```bash
demo_dir="$(mktemp -d)"
echo "$demo_dir"
cp -R assets/templates/project/. "$demo_dir/"
cd "$demo_dir"
mv AGENTS.md.tmpl AGENTS.md
mv gitignore.tmpl .gitignore
pnpm install
pnpm check
# 本示例尚无后端，明确启动模拟服务
pnpm dev:mock
```

`pnpm check` 依次运行 ESLint、Stylelint、类型检查、Vitest 和生产构建。停止开发服务后，首次执行浏览器测试可运行以下命令。

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

已有 Chrome 时也可直接执行 `PW_CHANNEL=chrome pnpm test:e2e`。浏览器测试覆盖 1440×900 和 375×812 两种视口。详细步骤见 [验收说明](references/verification.md)。
