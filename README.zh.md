[English](./README.md) | [简体中文](./README.zh.md)

# Profile Backup & Rollback

![XWorkmate v1.2.7](https://img.shields.io/badge/XWorkmate-v1.2.7-1455aa) ![DSH 0.4.0-rc.1](https://img.shields.io/badge/DSH-0.4.0--rc.1-1455aa) ![Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-087554) ![MITNC-1.0](https://img.shields.io/badge/Addendum-MITNC--1.0-875312) ![No-Anthropic](https://img.shields.io/badge/No--Anthropic-087554) ![Desktop](https://img.shields.io/badge/Desktop-local-485569)

恢复快照前预览配置变更。

## 插件展示截图

![快照管理与导入预览](./docs/screenshots/overview.png)

## 插件特性

- 创建本地快照，标记最近一次可用配置。
- 导入 ZIP 前比较合并和镜像方案。
- 快照排除凭证和会话历史。云服务卡片仅展示后续集成计划。

## 安装与启用

```sh
dsh plugin add @ai-workspace-lab/dsh-profile-backup-rollback-and-cloud-sync
```

上架后在插件市场（`dshmarket`）搜索 `@ai-workspace-lab/dsh-profile-backup-rollback-and-cloud-sync`，安装到当前配置并启用。手动注册时仅应用一次以下 `cordis.patch.yml`。

```yaml
- insert:
    - id: profile-backup-sync
      name: "@ai-workspace-lab/dsh-profile-backup-rollback-and-cloud-sync"
      config:
        edition: "global"
        maxAutoSnapshots: 10
```

## 兼容性矩阵

| 组件 | 目标环境 |
| --- | --- |
| DSH | 0.4.0-rc.1 |
| XWorkmate | v1.2.7 |
| Node.js | >=22.0.0 |
| Desktop | 本地主机 |
| Cloud-Web | 未声明支持独立网页端 |

## 协议与合规声明

[Apache-2.0](./LICENSE) + [MITNC-1.0](./LICENSE-MITNC-1.0). 附加条款仅适用于 Shipyard 原创部分及修改，限制特定主体使用。组合条款属于源码可用许可，保留上游原许可。

**No-Anthropic**。本包不依赖 Anthropic SDK 或模型，无需 Claude Code。

## 关于 XWorkmate


Powered by [XWork Technologies 官网](https://xworktech.com/)

[XWorkmate](https://xworktech.com/products/xworkmate/) 是 DeepSeek Harness 发行版。本插件面向 XWorkmate v1.2.7 和 DSH 0.4.0-rc.1。

Desktop · Apache-2.0 + MITNC-1.0 · No-Anthropic
