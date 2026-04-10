# 宠物店管理系统

一个面向宠物门店的全栈管理系统，包含客户可见的前台展示、会员预约查询、管理员后台管理，以及本地持久化数据存储。

项目适合以下场景：

- 宠物店官网展示与选宠咨询
- 门店服务预约管理
- 会员预约记录查询
- 管理员维护宠物、服务、轮播图、用户和门店信息
- 局域网内演示或内部试用

## 项目特点

- 前台与后台共用同一个前端工程，访问体验统一
- 后端提供完整 REST API
- 支持客户预约看宠、购买咨询、服务预约
- 支持管理员查看仪表盘、预约状态、会员数量和销售概览
- 支持局域网访问，可直接通过电脑 IP 分享给别人查看
- 内置演示数据和演示账号，拉起即可体验

## 技术栈

### 前端

- React 19
- TypeScript
- Vite
- React Router

### 后端

- Node.js
- Express
- TypeScript
- Zod
- bcryptjs
- JWT

### 数据存储

- 当前版本使用本地 JSON 文件持久化
- 数据文件位置：`apps/server/data/database.json`

说明：

- 原始设计是前后端加数据库的标准结构
- 由于当前 Windows 中文路径环境对部分数据库工具链兼容性不稳定，因此本版本落地为本地持久化存储，优先保证项目可运行、可演示、可分享
- 如果你后续需要，我可以继续把这一层替换成 MySQL 或 PostgreSQL

## 系统结构

```text
宠物店管理系统
├─ apps
│  ├─ web      前端应用（客户前台 + 会员中心 + 管理后台）
│  └─ server   后端 API 服务 + 本地持久化数据层
├─ package.json
└─ README.md
```

## 功能模块

### 1. 客户前台

- 首页展示
  - 门店介绍
  - 轮播图
  - 推荐宠物
  - 热门服务
- 宠物列表
  - 关键词搜索
  - 分类筛选
  - 价格区间筛选
- 宠物详情
  - 图片
  - 品种
  - 月龄
  - 疫苗信息
  - 价格
  - 标签
- 购买咨询 / 看宠预约
- 服务介绍
  - 精致洗护
  - 安心寄养
  - 幼宠健康咨询

### 2. 会员中心

- 会员登录
- 查看预约记录
- 查看预约状态

### 3. 管理后台

- 仪表盘
  - 在售宠物数
  - 已成交宠物数
  - 会员数量
  - 预计销售额
  - 预约状态统计
- 宠物管理
  - 新增
  - 编辑
  - 删除
  - 上下架状态维护
- 预约管理
  - 查看预约
  - 修改预约状态
- 服务管理
  - 新增
  - 编辑
  - 删除
- 用户管理
  - 查看会员信息
  - 查看会员预约次数
- 内容管理
  - 轮播图维护
- 系统设置
  - 店铺名称
  - 联系方式
  - 营业时间
  - 地址
  - 首页主副标题
  - 公告

## 默认演示账号

- 管理员账号：`admin`
- 管理员密码：`Admin123`

- 会员账号：`member`
- 会员密码：`Member123`

## 安装与启动

### 1. 安装依赖

在项目根目录执行：

```powershell
npm.cmd install
```

### 2. 初始化本地数据

```powershell
npm.cmd run db:init --workspace apps/server
```

这个命令会：

- 生成演示数据
- 写入默认店铺信息
- 写入宠物、服务、轮播图和预约记录

### 3. 启动开发环境

```powershell
npm.cmd run dev
```

默认会同时启动：

- 前端开发服务：`http://localhost:5173`
- 后端接口服务：`http://localhost:4000`

## 局域网分享访问

当前项目已经配置为支持局域网访问。

启动后，可以通过你电脑的局域网 IP 访问，例如：

```text
http://172.16.248.125:5173
```

说明：

- 前端已经配置为监听 `0.0.0.0`
- Vite 已配置 `/api` 代理到本地后端
- 后端也已经监听 `0.0.0.0`

如果别人无法访问，通常检查：

1. 是否在同一个局域网
2. Windows 防火墙是否拦截了 5173 端口
3. 当前电脑是否切换了网络，导致 IP 变化

## 常用命令

### 根目录

```powershell
npm.cmd run dev
npm.cmd run build
```

### 前端

```powershell
npm.cmd run dev --workspace apps/web
npm.cmd run build --workspace apps/web
```

### 后端

```powershell
npm.cmd run dev --workspace apps/server
npm.cmd run build --workspace apps/server
npm.cmd run db:init --workspace apps/server
```

## 打包构建

```powershell
npm.cmd run build
```

构建输出：

- 前端产物：`apps/web/dist`
- 后端产物：`apps/server/dist`

## API 概览

### 公开接口

- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/public/home`
- `GET /api/public/pets`
- `GET /api/public/pets/:id`
- `GET /api/public/services`
- `POST /api/public/appointments`

### 会员接口

- `GET /api/customer/appointments`

### 管理员接口

- `GET /api/admin/dashboard`
- `GET /api/admin/pets`
- `POST /api/admin/pets`
- `PUT /api/admin/pets/:id`
- `DELETE /api/admin/pets/:id`
- `GET /api/admin/services`
- `POST /api/admin/services`
- `PUT /api/admin/services/:id`
- `DELETE /api/admin/services/:id`
- `GET /api/admin/appointments`
- `PATCH /api/admin/appointments/:id/status`
- `GET /api/admin/users`
- `GET /api/admin/banners`
- `POST /api/admin/banners`
- `PUT /api/admin/banners/:id`
- `DELETE /api/admin/banners/:id`
- `GET /api/admin/settings`
- `PUT /api/admin/settings`

## 目录说明

### 前端

- `apps/web/src/App.tsx`
  - 主路由与页面逻辑
- `apps/web/src/index.css`
  - 全局样式
- `apps/web/vite.config.ts`
  - Vite 配置，包含局域网访问与 API 代理

### 后端

- `apps/server/src/index.ts`
  - API 入口
- `apps/server/src/lib/store.ts`
  - 本地持久化读写
- `apps/server/src/lib/seed-data.ts`
  - 默认演示数据
- `apps/server/src/scripts/init-db.ts`
  - 初始化数据库脚本
- `apps/server/src/types.ts`
  - 系统数据类型定义

## 当前实现说明

当前版本已经实现：

- 前台展示
- 宠物筛选
- 宠物详情
- 在线预约
- 会员登录与记录查看
- 管理后台增删改查
- 局域网访问

当前版本暂未实现：

- 真正的 MySQL / PostgreSQL 接入
- 文件上传
- 图片后台上传管理
- 多管理员权限细分
- 订单支付
- 短信通知

## 后续可扩展方向

- 接入 MySQL
- 接入 Redis 做缓存
- 增加文件上传到 OSS / COS
- 增加订单模块与支付模块
- 增加员工排班和寄养床位管理
- 增加数据报表导出
- 部署到云服务器并通过域名访问

## 适合继续迭代的场景

- 做毕业设计
- 做课程项目
- 做小型门店管理系统原型
- 做客户演示版
- 做内部业务试用版

如果你接下来要把它正式部署到 GitHub、云服务器、或者切换成 MySQL，我可以继续帮你一步一步处理。
