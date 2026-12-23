---
name: vue3-project-scaffold
description: 从需求、原型或现有工程独立搭建和维护 Vue 3 + TypeScript 前端。默认采用 Ant Design Vue，适合生产界面、组件拆分、集中样式、API 分包、Pinia 状态管理、接口级 Mock、联调与增量开发。按当前项目确定领域、接口、设计与权限。
---

# Vue 3 项目搭建与维护

根据本次目标直接交付。仅从用户需求、已提供的资料和目标项目推导业务。所有模板和参考均在本目录内，独立可用。不要寻找配套技能、安排外部工作流或要求先生成其他工程。具体产品、品牌、页面、主键、角色、权限、响应包、分页、业务码和后端技术都没有预设。测试夹具只验证行为，禁止带入生成项目的业务逻辑。

## 选择入口

下列入口可独立使用，按需求组合。仅要求分析、设计、契约或评审时不初始化项目。先读已有代码和约定，无依据时只询问影响核心体验或破坏性变更的问题。

| 目标 | 执行方法 |
| --- | --- |
| 搭页面或还原设计 | 读 [视觉设计](references/visual-design.md) 和 [组件与样式](references/architecture.md)。先完成布局、组件与关键交互。只要界面时停在这里，不等待接口，不虚构网络请求 |
| 全部或部分接口未就绪 | 按 [模拟与发布](references/integration.md) 仅为未就绪且需要演示的操作创建 mock/。已接入的操作直接请求后端，同页可以混用。原型构建输出 dist/，不自行上传 |
| 整理接口需求或比对任意契约 | 按 [契约工作](references/contracts.md) 从页面、请求、Mock 或文档生成实际草案、差异与联调状态。已有真实 API 可以直接开始，无需先写 Mock |
| 接入真实接口 | 依据实际契约在 src/api 适配并验收。按 [接口接入](references/integration.md#接入并清理) 立即删除本次已接入操作的注册、处理器和专属数据。保留其他操作仍依赖的部分，真实失败不回退 |
| 新增页面、重构、继续已有项目 | 按 [增量维护](references/continuity.md) 核实页面、组件、数据和验证状态。保留手写逻辑和用户改动，只改受影响范围，重复执行不重复注册或覆盖文档 |
| 扩展工程能力 | 仅按项目需要从 [通用能力](references/reuse.md) 和 [环境与发布](references/deployment.md) 选择工具、测试或部署配置 |

## 生成边界

- 凡涉及 UI，先读 [UI/UX 规则](references/ui-ux.md)。默认按需使用 Ant Design Vue、图标和 ConfigProvider。按正式产品实现界面、文案、反馈、权限和交互。主动验证长文本、重叠、窄屏、首次加载、局部刷新、空结果、异常恢复和操作便利性。
- Mock 只在 API 请求边界模拟数据和行为。页面、布局、组件、Composable 和 Store 不识别来源。禁止模拟标识、调试面板、额外路由或基于来源变化的文案和按钮。相同契约和结果必须呈现相同 UI。
- 涉及网络或共享状态时读 [API 与 Store 分包](references/modules.md)。每个 `src/api/<模块>/` 用 `types.ts` 声明请求和响应，`index.ts` 实现请求并统一导出函数和类型。Pinia 按状态职责建立 `src/stores/<模块>/index.ts`，先拆独立状态，再按需提取 types.ts、actions.ts 等文件。只生成有实际使用者的模块。

## 初始化与长期约束

1. 空目录可复制 [基础模板](assets/templates/project/) 及隐藏文件。初始化时在项目根目录生成 `.env.development`、`.env.test`、`.env.production` 三份配置，按 [环境规则](references/deployment.md#三套环境) 分别填写公开的 API 地址。将 gitignore.tmpl 改名为 .gitignore，把 [AGENTS.md.tmpl](assets/templates/project/AGENTS.md.tmpl) 落为目标项目根目录 **AGENTS.md**，根据实际目录和命令修改。已有文件只合并适用规则。以 [默认选项](assets/config/defaults.yaml) 为可覆盖建议，既有项目优先复用当前技术栈和锁文件。
2. 模板首页仅有本地布局设置，注册表为空。按用户产品替换布局、文案、路由、样式和测试，不能将模板当成固定业务。没有模拟需求时跳过 mock/。不要批量复制 optional/，只引入实际会用到的文件和依赖。
3. 先查组件清单和源码。路由 View 负责编排，即便文件较短也要拆出独立列表、编辑器和弹窗，复杂逻辑收进组合式函数。所有自有样式统一放 src/assets/style/，Vue 文件只引用外部样式。新增或修改表格、列表、导航、卡片等界面时，按 [长文本布局](references/architecture.md#长文本布局) 限定文字边界，保证图标、相邻字段和操作可见可用。用长文案在真实浏览器检查局部重叠，省略后提供全文入口。
4. 将当前项目的视觉决定写入 DESIGN.md，公共组件写入 docs/components.md，进度及证据写入 docs/project-status.md。实际存在数据交互时按范围维护接口资料。交付项目 README，列明三份配置、实际命令和各自的输出目录。开发只用 `pnpm dev`。开发和构建共用 `mock/routes.ts`，按 HTTP 方法和相对路径匹配，未登记的请求默认走真实接口。不设全局数据源开关或另设启动命令。

按 [验收说明](references/verification.md) 检查本次交付。说明数据来源、修改范围、复用与拆分决定、实际验证和未确认项。
