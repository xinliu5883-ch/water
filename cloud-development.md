# 微信云开发配置说明

当前小程序已接入云环境：

```text
cloud1-d9gs9rlvb508e8960
```

## 小程序端已完成

- `miniprogram/app.ts` 启动时执行 `wx.cloud.init`。
- `miniprogram/utils/cloud.ts` 统一管理云环境、数据库读写、头像上传。
- `miniprogram/utils/storage.ts` 保持本地优先，写入后自动同步云端。
- 启动时会尝试：
  1. 从云端拉取设置、资料、记录；
  2. 合并到本地；
  3. 再把本地数据推到云端。
- 个人中心支持手动点“同步”。

## 需要在云开发控制台确认

在微信开发者工具顶部打开“云开发”，进入环境 `cloud1-d9gs9rlvb508e8960`，确认数据库里有以下集合：

```text
drink_records
user_settings
user_profile
```

如集合不存在，请手动创建。

## 推荐权限

开发阶段可以先使用：

```text
仅创建者可读写
```

这样每个微信用户只能读写自己通过小程序创建的数据。后续如果要做共享、管理员统计或服务端校验，再改为云函数读写。

## 数据集合含义

### drink_records

单次喝水记录。主要字段：

- `recordId`
- `date`
- `time`
- `volume`
- `cupIndex`
- `timestamp`
- `createdAt`
- `updatedAt`
- `deletedAt`
- `syncStatus`

### user_settings

用户喝水目标设置。主要字段：

- `singleton`: `settings`
- `dailyCupTarget`
- `defaultCupVolume`
- `dailyVolumeTarget`
- `updatedAt`

### user_profile

用户资料。主要字段：

- `singleton`: `profile`
- `avatarUrl`
- `nickName`
- `updatedAt`

头像会优先上传到云存储 `avatars/` 目录，然后把云文件 ID 保存到 `avatarUrl`。
