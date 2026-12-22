# 组件、逻辑与样式归属

## 找到最小的复用范围

| 能力 | 起点 | 何时提升 |
| --- | --- | --- |
| 路由和页面编排 | src/views/<业务>/<名称>View.vue | 跨页面壳层移入 layouts |
| 独立区域和交互 | 同一 View 旁的 components/ | 同业务复用移入 features/<业务>/components |
| 通用交互与展示 | src/components/base、common 等 | API 不出现用户、订单等业务类型 |
| 副作用、校验、派生状态 | 就近的 composables/useXxx.ts | 按复用范围移入业务或全局 composables |
| 无状态转换、共享类型 | 先与领域逻辑同放 | 确认跨域复用才放 utils、types |

先搜索同义行为和现有组件库。一个元素因视觉稍有不同，优先使用主题变量、插槽或组合。只有业务含义和变化节奏相近才共享组件。两个列表刚好都有三列，不足以抽象全能表格。避免布尔属性不断堆叠。页面私有组件不可从其他页面直接导入。

例如员工管理可以按下图拆分。筛选条件、加载、错误与翻页只有一处状态源。

```text
views/employees/EmployeeListView.vue
  ├─ components/EmployeeFilters.vue  输入草稿，提交条件并重置页码
  ├─ components/EmployeeTable.vue    展示结果，发出选中或编辑事件
  ├─ composables/useEmployees.ts     管理查询、请求取消与重试
  ├─ features/employees/EmployeeForm.vue   新增、编辑共用表单
  └─ components/common/AppPagination.vue   复用全局分页控件
```

示意中的后两项从 src 根目录引用。新增和编辑仅在字段与校验逻辑确实共用时复用表单。路由入口组合各区域，避免把整页搬进一个巨型子组件。复合页面即便很短也要拆出独立列表和弹窗，查询与分页逻辑归入组合式函数。独立弹窗组件负责焦点管理、Escape 关闭与焦点还原。所有权明确后使用类型化 defineProps、defineEmits、defineModel，避免直接修改父对象或解构丢失响应性。对列表用稳定业务键，表单标签和控件关联，多实例 ID 互不冲突。按生命周期清理事件、定时器和请求。

## 样式组织

- 新项目统一使用 src/assets/style/。tokens 放语义变量，base 放重置，themes 覆盖变量，mixins 只定义复用能力。index.scss 在 main.ts 引一次。按需创建目录，避免把输出 CSS 的文件注入每个 SFC。
- 路径与所属层对应，如 src/views/employees/components/EmployeeTable.vue 引用 `<style scoped lang="scss" src="@/assets/style/views/employees/employee-table.scss"></style>`。复杂页面按路由再分子目录，避免同名。迁移旧样式保留 scoped、module、媒体规则、资源相对位置和级联次序，验证抽离前后效果。
- 使用 token 控制色彩、字阶、间距、圆角和动效。有限状态用 class 或 data 属性，进度等动态值仅以 `:style="{ '--progress': percent + '%' }"` 传入，属性声明写在 SCSS。局部避免宽泛选择器，第三方覆盖以限定容器和少量 :deep 为主。主题切换和折叠状态均实测。
- 大型工程分层示例：layouts 负责导航壳层，views 负责路由编排，features 负责跨页面能力，components 只依赖公共原语。api 依赖 http，二者不依赖界面。避免反向导入和跨页面私有引用。
