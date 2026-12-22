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

### 对接后台

```text
$vue3-project-scaffold 读取 docs/swagger.json，在现有 Vue 项目新增员工管理页。
支持按部门和状态筛选、翻页、编辑、失败重试及无权限提示。
沿用现有登录和国际化，复用分页组件，并为接口错误和空结果增加测试。
```

后端响应结构以实际契约为准。支持按 [接口约定](references/integration.md) 适配 Go 五位业务码或 FastAPI 响应。没有服务端时可明确要求使用本地演示数据。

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
| `src/http/`、`src/api/` | 按需添加客户端与业务接口，隔离后端数据格式 |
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
pnpm dev
```

`pnpm check` 依次运行 ESLint、Stylelint、类型检查、Vitest 和生产构建。停止开发服务后，首次执行浏览器测试可运行以下命令。

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

已有 Chrome 时也可直接执行 `PW_CHANNEL=chrome pnpm test:e2e`。浏览器测试覆盖 1440×900 和 375×812 两种视口。详细步骤见 [验收说明](references/verification.md)。
