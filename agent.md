# 喝水记录小程序 Agent 开发手册

## 项目定位

这是一个微信原生小程序项目，目标是做一个轻量的喝水记录工具：用户每天记录 4 杯水，能查看最近记录和基础统计。

当前仓库已完成第一版本地 MVP：今日记录、历史记录、设置、个人中心、本地存储和记录编辑弹窗都已接入。后续重点是体验打磨、统计扩展，以及微信登录和云同步。

## 技术栈

- 平台：微信小程序原生框架
- 语言：TypeScript
- 样式：Less
- 渲染：Skyline + glass-easel
- 类型：`miniprogram-api-typings`
- 存储：本地存储，优先使用 `wx.getStorageSync` / `wx.setStorageSync`
- 云端：微信云开发，环境 ID `cloud1-d9gs9rlvb508e8960`
- 工具：微信开发者工具负责预览、编译和上传

关键配置：

- `project.config.json`
  - `miniprogramRoot`: `miniprogram/`
  - `compileType`: `miniprogram`
  - 编译插件：`typescript`、`less`
  - `skylineRenderEnable`: `true`
  - `componentFramework`: `glass-easel`
  - 基础库版本：`2.32.3`
- `tsconfig.json`
  - `strict`: `true`
  - `noImplicitAny`: `true`
  - `noUnusedLocals`: `true`
  - `noUnusedParameters`: `true`
  - `typeRoots`: `./typings`

## 当前目录结构

```text
.
├── agent.md
├── package.json
├── project.config.json
├── project.private.config.json
├── tsconfig.json
├── miniprogram/
│   ├── app.json
│   ├── app.less
│   ├── app.ts
│   ├── sitemap.json
│   ├── components/
│   │   ├── navigation-bar/
│   │       ├── navigation-bar.json
│   │       ├── navigation-bar.less
│   │       ├── navigation-bar.ts
│   │       └── navigation-bar.wxml
│   │   ├── record-editor/
│   │   └── water-cup/
│   ├── pages/
│   │   ├── history/
│   │   ├── index/
│   │   │   ├── index.json
│   │   │   ├── index.less
│   │   │   ├── index.ts
│   │   │   └── index.wxml
│   │   ├── profile/
│   │   ├── settings/
│   │   └── logs/
│   │       ├── logs.json
│   │       ├── logs.less
│   │       ├── logs.ts
│   │       └── logs.wxml
│   ├── types/
│   │   └── index.ts
│   └── utils/
│       ├── date.ts
│       ├── storage.ts
│       └── util.ts
└── typings/
    ├── index.d.ts
    └── types/
```

## 当前代码状态

- `miniprogram/app.ts` 启动时初始化本地设置、资料和记录存储。
- `miniprogram/pages/index/*` 是今日喝水首页。
- `miniprogram/pages/history/*` 支持按日期查看、补记、修改、删除。
- `miniprogram/pages/settings/*` 支持设置每日杯数和默认容量。
- `miniprogram/pages/profile/*` 支持本地头像、昵称和摘要展示。
- `miniprogram/pages/logs/*` 仍保留在仓库中，但已不在 `app.json` 注册。
- `miniprogram/components/navigation-bar/*` 是可复用自定义导航栏组件，当前页面均已通过 `usingComponents` 引入。
- `miniprogram/components/water-cup/*` 是杯子展示组件。
- `miniprogram/components/record-editor/*` 是新增/修改/删除喝水记录弹窗。
- `miniprogram/types/index.ts` 定义业务类型。
- `miniprogram/utils/date.ts` 和 `miniprogram/utils/storage.ts` 封装日期和本地存储逻辑。
- `miniprogram/utils/cloud.ts` 封装云开发初始化、云数据库同步和头像上传。
- `cloud-development.md` 记录云数据库集合和权限配置。
- `package.json` 提供 `typecheck` 脚本，安装依赖后可执行 `npm run typecheck`。

## 产品目标

### 首页：今日喝水

- 展示今日日期和目标进度。
- 展示 4 个杯位。
- 点击未完成杯位：记录当前时间。
- 点击已完成杯位：撤销该杯记录，或弹出确认后撤销。
- 展示今日已喝杯数、完成百分比和完成状态。

### 历史页：最近记录

- 展示最近 7 天记录。
- 每天显示 4 杯完成情况。
- 展示每杯具体记录时间。

### 统计页：基础统计

- 展示最近 7 天每日完成杯数。
- 展示 7 日完成率。
- 可选：连续完成天数。

## 建议数据模型

```typescript
export interface DrinkRecord {
  id: string
  date: string
  cupIndex: number
  time: string
  timestamp: number
}

export interface DailyStats {
  date: string
  cups: Array<DrinkRecord | null>
  completed: number
  isCompleted: boolean
}
```

约定：

- `date` 使用 `YYYY-MM-DD`。
- `time` 使用 `HH:mm`。
- `cupIndex` 范围为 `0` 到 `3`。
- 每天目标杯数先固定为 `4`，后续如需配置再抽成常量或设置项。
- 本地存储 key 建议为 `drink_records`。

## 建议新增模块

```text
miniprogram/
├── components/
│   ├── navigation-bar/
│   └── water-cup/
├── pages/
│   ├── index/
│   ├── history/
│   └── stats/
├── types/
│   └── index.ts
└── utils/
    ├── date.ts
    ├── storage.ts
    └── util.ts
```

职责建议：

- `types/index.ts`：集中放 `DrinkRecord`、`DailyStats` 等业务类型。
- `utils/date.ts`：日期格式化、最近 7 天日期生成、今日 key 获取。
- `utils/storage.ts`：封装记录读取、保存、按日期查询、添加/删除杯位。
- `components/water-cup/`：只负责杯位展示和点击事件，不直接读写存储。
- `pages/index/`：编排今日数据、调用存储工具、更新视图。
- `pages/history/`：读取最近 7 天数据并展示。
- `pages/stats/`：基于同一份记录计算统计。

## 开发约定

- 保持 TypeScript 严格模式，不引入 `any`。微信事件类型不清楚时，优先定义局部接口或使用 `WechatMiniprogram` 类型。
- 新页面必须在 `miniprogram/app.json` 的 `pages` 中注册。
- 新页面如需自定义导航栏，在页面 `.json` 里声明：

```json
{
  "usingComponents": {
    "navigation-bar": "/components/navigation-bar/navigation-bar"
  }
}
```

- 页面文件保持微信小程序四件套命名：`*.ts`、`*.wxml`、`*.less`、`*.json`。
- 数据读写集中放在 `utils/storage.ts`，避免页面之间重复拼装 storage 逻辑。
- 日期和 ID 生成集中放在工具模块，避免多个页面格式不一致。
- 不要把 quickstart 的 `logs` 示例继续扩展为业务逻辑；喝水记录应使用独立存储 key。
- Less 使用 `rpx` 为主，整体风格保持清爽、易扫读，避免复杂装饰。
- Skyline/glass-easel 下优先使用基础小程序组件和简单布局，谨慎使用兼容性不确定的写法。

## 推荐实施顺序

1. 在微信开发者工具中完整验证四个 tab 页面。
2. 打磨表单输入、删除确认、空状态和异常数据处理。
3. 增加最近 7 天/30 天统计页或统计模块。
4. 在云开发控制台确认集合 `drink_records`、`user_settings`、`user_profile` 已创建。
5. 完整验证跨设备登录后的云同步表现。
6. 视需要删除 `pages/logs` 示例文件。

## 验证方式

每次修改后至少做以下检查：

- 执行 `npm run typecheck`，或在未安装依赖时执行 `npx -p typescript@4.9.5 tsc --noEmit --skipLibCheck`。
- 用微信开发者工具导入根目录 `C:\Users\xinli\Desktop\miniprogram` 编译预览。
- 验证首页记录、撤销、刷新后数据仍存在。
- 验证历史页和统计页读取同一份 `drink_records` 数据。
- 验证清空/首次启动时页面不报错。

## 注意事项

- `project.private.config.json` 是本机私有配置，一般不要为了业务功能修改。
- `appid` 已在 `project.config.json` 中配置，除非明确要求，不要改动。
- `typings/` 由小程序类型定义提供，通常不要手动编辑内部 `types/wx/*`。
- 当前终端直接读取中文时可能出现乱码，读写中文文件时使用 UTF-8。
- 修改已有文件前先确认是否有用户未提交改动，避免覆盖用户工作。
