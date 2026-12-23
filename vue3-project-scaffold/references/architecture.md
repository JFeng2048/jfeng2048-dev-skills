# 组件、逻辑与样式归属

遵循 [UI/UX 规则](ui-ux.md)。共享状态和接口按 [API 与 Pinia 分包](modules.md) 组织，避免在视图或 Store 中创建 HTTP 客户端。

## 找到最小的复用范围

| 能力 | 起点 | 何时提升 |
| --- | --- | --- |
| 路由和页面编排 | src/views/<业务>/<名称>View.vue | 跨页面壳层移入 layouts |
| 独立区域和交互 | 同一 View 旁的 components/ | 同业务复用移入 features/<业务>/components |
| 通用交互与展示 | src/components/base、common 等 | 接口不依赖具体业务类型 |
| 副作用、校验、派生状态 | 就近的 composables/useXxx.ts | 按复用范围移入业务或全局 composables |
| 无状态转换、共享类型 | 先与领域逻辑同放 | 确认跨域复用才放 utils、types |

先搜索同义行为和现有组件库。一个元素因视觉稍有不同，优先使用主题变量、插槽或组合。只有业务含义和变化节奏相近才共享组件。两个列表刚好都有三列，不足以抽象全能表格。避免布尔属性不断堆叠。页面私有组件不可从其他页面直接导入。

按页面职责决定边界。例如一个含筛选和列表的复合页，筛选组件维护输入草稿，结果区只接收数据并发出操作事件，组合式函数管理已提交条件、分页、取消和重试。没有此类交互的页面无需照搬结构。

路由入口组合各区域，避免把整页搬进一个巨型子组件。复合页面即便很短也要拆出独立列表和弹窗，查询与分页逻辑归入组合式函数。独立弹窗组件负责焦点管理、Escape 关闭与焦点还原。所有权明确后使用类型化 defineProps、defineEmits、defineModel，避免直接修改父对象或解构丢失响应性。对列表用稳定业务键，表单标签和控件关联，多实例 ID 互不冲突。按生命周期清理事件、定时器和请求。

## 样式组织

- 新项目统一使用 src/assets/style/。tokens 放语义变量，base 放重置，themes 覆盖变量，mixins 只定义复用能力。index.scss 在 main.ts 引一次。按需创建目录，避免把输出 CSS 的文件注入每个 SFC。
- 路径与所属层对应，如 src/views/home/components/PreviewGrid.vue 引用 `<style scoped lang="scss" src="@/assets/style/views/home/preview-grid.scss"></style>`。复杂页面按路由再分子目录，避免同名。迁移旧样式保留 scoped、module、媒体规则、资源相对位置和级联次序，验证抽离前后效果。
- 使用 token 控制色彩、字阶、间距、圆角和动效。有限状态用 class 或 data 属性，进度等动态值仅以 `:style="{ '--progress': percent + '%' }"` 传入，属性声明写在 SCSS。局部避免宽泛选择器，第三方覆盖以限定容器和少量 :deep 为主。主题切换和折叠状态均实测。
- 大型工程分层示例：layouts 负责导航壳层，views 负责路由编排，features 负责跨页面能力，components 只依赖公共原语。api 依赖 http，二者不依赖界面。避免反向导入和跨页面私有引用。

## 长文本布局

先按内容用途和相邻元素分配宽度，再选择换行或省略。文本长度由用户输入、接口、语言和字体决定，不用字符数推算宽度。字段内容不得越过当前区域，遮挡相邻单元格、下一行或操作按钮。

- **布局边界**。Flex 中图标、徽标和必要操作保留尺寸，文字项用 `flex: 1 1 auto` 和 `min-inline-size: 0`。嵌套容器逐层检查自动最小宽度。Grid 的弹性列用 `minmax(0, 1fr)`，为图标和操作留独立列与 gap。宽度仍不足时将次要内容换至下一行。
- **紧凑名称**。只在有可用宽度的块级文字节点应用单行省略。保留完整原始值，复用详情链接、可展开文本或支持键盘、触屏的全文查看器。不要仅靠 hover、title 或截取字符串。短值正常显示，无需额外控件。
- **正文和标识**。说明、错误消息、URL、连续标识符等需要读全时，允许换行并设置 `overflow-wrap: anywhere`。取消父级继承的 nowrap 和固定行高限制，让整行随内容增高。虚拟列表若只支持固定行高，使用省略和独立详情入口。
- **表格**。原生表格需要明确总宽和列宽，按内容给状态和操作列留足空间。窄屏可在外层局部横向滚动，按实际列宽总和设置表格最小宽度，或改成分行布局。固定列需预留宽度和不透明背景，不能让可滚动内容永久被盖住。组件库优先用列宽、溢出与全文提示能力，同时检查自定义插槽里的图标、链接、嵌套 Flex 和文字节点。不要在整行、全页或包含菜单的单元格上统一加 overflow: hidden。

[基础样式](../assets/templates/project/src/assets/style/base/_text-layout.scss) 由 index.scss 引入。以下结构适合原生表格中的图标与长名称，外层 `.table-scroll` 直接包裹 table。图标用明确的宽高或外部样式约束，避免原图尺寸撑开网格。没有现成详情入口时，可使用原生 details 展开，全文在本列内换行。

```vue
<div class="cell-label">
  <img :src="icon" width="32" height="32" alt="" />
  <details>
    <summary class="text-ellipsis">{{ label }}</summary>
  </details>
</div>
```

`.cell-label` 用于一个图标加一个文字区。单独的文字字段直接用 `.text-wrap` 或 `.text-ellipsis`。有详情链接时把 `.text-ellipsis` 放在链接上，不要在 summary 内嵌套链接。若表格需局部滚动，在对应外部 SCSS 中为 `.table-scroll` 设置 `--table-min-width`。按 [长文本验收](verification.md#长文本验收) 检查真实渲染。
