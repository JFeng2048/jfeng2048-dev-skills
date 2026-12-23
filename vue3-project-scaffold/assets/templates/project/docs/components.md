# 组件目录

新增组件前按行为、输入、输出和插槽检索本表与实际源码。仅跨页面或全局使用的能力入表，避免与页面私有目录重复。

| 名称与路径 | 适用范围 | 输入、输出与边界 |
| --- | --- | --- |
| [ChoiceGroup](../src/components/base/ChoiceGroup.vue) | 公共单选组 | label、name、options，字符串 v-model，可通过默认插槽渲染选项。每组使用独立 name |
| [SiteHeader](../src/layouts/components/SiteHeader.vue) | 页面布局 | 品牌与语言选择，按需使用 Ant Design Vue Button 和语言图标 |
| [useLatestQuery](../src/composables/useLatestQuery.ts) | 异步查询 | 接收带 signal 的读取函数，提供 run、cancel、reset、data、error、loading、hasLoaded、initialLoading、refreshing。写操作不使用自动取消策略 |

公共能力变更时在原行更新用途、限制、替代关系和链接。
