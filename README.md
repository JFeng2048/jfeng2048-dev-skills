# jfeng2048-dev-skills

[JFeng2048/jfeng2048-dev-skills](https://github.com/JFeng2048/jfeng2048-dev-skills) 收录了一组可按需安装的开发技能，覆盖数据库设计、Go 和 FastAPI 后端、Vue 3 前端、原生移动应用、Wails 桌面应用与界面设计。

## 快速安装

准备好 Git 和带有 `npx` 的 Node.js，在目标项目目录执行命令。只需要一个技能时，**直接指定技能目录**。在使用子模块的版本中，这样可以跳过 `huashu-design` 的图片、音频和其他素材。

以下命令从主仓库为当前项目的 Codex 安装数据库设计技能。

```bash
npx skills add JFeng2048/jfeng2048-dev-skills/database-schema-designer -a codex
```

加上 `-g` 可以安装到用户级。省略 `-a codex` 可以在安装时选择其他客户端。安装示例使用 [skills CLI](https://github.com/vercel-labs/skills) 的 `1.12.1` 版。

本页的远程命令均指向主仓库的默认分支。如果你正在阅读 fork，尚未合并的技能可以在包含该技能的本地仓库根目录安装，例如 `npx skills add ./sql-to-go-restfulapi-scaffold`。

## 技能目录

| 技能 | 适合的任务 |
| --- | --- |
| [database-schema-designer](database-schema-designer/SKILL.md) | 从业务需求设计表、索引和约束，生成建表 SQL 与数据库设计文档 |
| [sql-to-go-restfulapi-scaffold](sql-to-go-restfulapi-scaffold/README.md) | Go 三层 API，支持 net/http 或 Gin 搭配 sqlc 或 GORM、MySQL / PostgreSQL、Zerolog、Goose 迁移、跨表事务与只读查询 |
| [sql-to-fastapi-restfulapi-scaffold](sql-to-fastapi-restfulapi-scaffold/SKILL.md) | 从建表 SQL 生成 FastAPI 项目，按表结构变更同步接口、测试与文档 |
| [vue3-project-scaffold](vue3-project-scaffold/README.md) | 使用 Ant Design Vue 搭建 Vue 3 前端，按模块组织 API 与 Pinia，逐接口联调并验证响应式布局 |
| [prototype-to-android-native-app](prototype-to-android-native-app%28Fragmject%29/SKILL.md) | 从 HTML、设计稿或 PRD 生成 Kotlin 和 Jetpack Compose 多模块工程 |
| [prototype-to-ios-native-app](prototype-to-ios-native-app%28AwesomeSwift%29/SKILL.md) | 从原型生成 SwiftUI 工程，包含路由、网络层与模拟数据 |
| [wails-app-dev](wails-app-dev/SKILL.md) | 开发、打包和排查 Wails 桌面应用，处理窗口、安装器与多语言问题 |
| [frontend-design](frontend-design/SKILL.md) | 设计或调整网页界面的布局、字体、配色和视觉风格 |
| [huashu-design](https://github.com/alchaincyf/huashu-design/tree/v3.5.0) | 制作交互原型、幻灯片、动画和信息图，由上游子模块提供 |

### 按目录安装

每行独立执行。Android 和 iOS 的目录名带括号，使用引号保留完整路径。调用技能时使用上表中的技能名。

```bash
npx skills add JFeng2048/jfeng2048-dev-skills/database-schema-designer
npx skills add JFeng2048/jfeng2048-dev-skills/sql-to-go-restfulapi-scaffold
npx skills add JFeng2048/jfeng2048-dev-skills/sql-to-fastapi-restfulapi-scaffold
npx skills add JFeng2048/jfeng2048-dev-skills/vue3-project-scaffold
npx skills add "JFeng2048/jfeng2048-dev-skills/prototype-to-android-native-app(Fragmject)"
npx skills add "JFeng2048/jfeng2048-dev-skills/prototype-to-ios-native-app(AwesomeSwift)"
npx skills add JFeng2048/jfeng2048-dev-skills/wails-app-dev
npx skills add JFeng2048/jfeng2048-dev-skills/frontend-design
```

### 从主仓库安装花叔设计

```bash
npx skills add JFeng2048/jfeng2048-dev-skills --skill huashu-design
```

根目录的 `huashu-design/` 与其他技能并列。采用子模块的版本通过 Git 记录[上游地址](.gitmodules)和固定提交 [9371131](https://github.com/alchaincyf/huashu-design/commit/937113133ae446a69ea19d4ceed6cbd2ed3c7735)（`v3.5.0`）。安装时需要能访问上游仓库。上游发布新版本后，本仓库仍使用固定提交，直到维护者更新指针。

使用 `skills@1.12.1` 时，安装目录中可能附带指向临时目录的 `.git` 文件。技能内容可以正常读取。如果需要修改花叔设计的源码，请使用下方的子模块工作区进行 Git 操作。

### 浏览全部技能

```bash
npx skills add JFeng2048/jfeng2048-dev-skills --list
```

扫描仓库根目录时，CLI 会初始化同级子模块。即使使用 `--list` 或 `--skill` 筛选，也可能下载设计素材。网络较慢时优先用上面的目录命令。

## 使用示例

安装后，在 Codex 中可以先生成数据库设计，再用生成的文件创建后端。

```text
$database-schema-designer 为部门与员工管理系统设计 PostgreSQL 表。
员工必须属于有效部门，采用软删除，部门下有在职员工时禁止删除。
输出 schema.sql 和 database-design.md。
```

```text
$sql-to-go-restfulapi-scaffold 读取 schema.sql 和 database-design.md，
生成 Go API。员工列表支持按部门名称和状态分页筛选，
并为部门删除限制补齐测试和 Swagger 文档。
```

Vue 前端可独立从设计稿、需求或已有项目开始。

```text
$vue3-project-scaffold 根据我的原型在 ./web 创建 Vue 3 项目。
复用组件，集中管理样式，按实际页面整理设计约定和接口需求。
```

## 本地开发

只需要主仓库时使用浅克隆，避免下载历史版本中的大文件。

```bash
git clone --depth 1 https://github.com/JFeng2048/jfeng2048-dev-skills.git
cd jfeng2048-dev-skills
npx skills add ./database-schema-designer
```

如果克隆后 `huashu-design/` 为空，先执行第一行取回子模块。目录中已有 `SKILL.md` 时，直接执行第二行。

```bash
git submodule update --init --depth 1 -- huashu-design
npx skills add ./huashu-design
```

GitHub 源码 ZIP 不包含子模块内容。iOS 示例工程可根据[示例生成步骤](prototype-to-ios-native-app%28AwesomeSwift%29/README.md)从模板重建。贡献变更时请保留各技能的来源与许可说明，避免提交生成工程、构建缓存或本地凭证。
