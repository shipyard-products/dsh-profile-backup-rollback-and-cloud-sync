[English](./README.md) | [简体中文](./README.zh.md)

# Profile Backup & Rollback

![XWorkmate v1.2.7](https://img.shields.io/badge/XWorkmate-v1.2.7-1455aa) ![DSH 0.4.0-rc.1](https://img.shields.io/badge/DSH-0.4.0--rc.1-1455aa) ![Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-087554) ![MITNC-1.0](https://img.shields.io/badge/Addendum-MITNC--1.0-875312) ![No-Anthropic](https://img.shields.io/badge/No--Anthropic-087554) ![Desktop](https://img.shields.io/badge/Desktop-local-485569)

Preview profile changes before restoring a snapshot.

## Showcase

![Snapshot controls and import preview](./docs/screenshots/overview.png)

## Features

- Create local snapshots and pin a last known good configuration.
- Compare merge and mirror plans before applying a ZIP import.
- Credentials and session history are excluded. Cloud provider cards describe planned integrations.

## Installation

```sh
dsh plugin add @ai-workspace-lab/dsh-profile-backup-rollback-and-cloud-sync
```

Once listed, search DSH Market (`dshmarket`) for `@ai-workspace-lab/dsh-profile-backup-rollback-and-cloud-sync`, install it in the active profile and enable it. For manual setup, apply this `cordis.patch.yml` once.

```yaml
- insert:
    - id: profile-backup-sync
      name: "@ai-workspace-lab/dsh-profile-backup-rollback-and-cloud-sync"
      config:
        edition: "global"
        maxAutoSnapshots: 10
```

### Host routes

All routes under `/api/profile-backup/v1/` enforce loopback/`verifyDesktop` host verification, request body size caps, and redacted error responses:

- `GET /api/profile-backup/v1/status`
- `GET /api/profile-backup/v1/snapshots`
- `POST /api/profile-backup/v1/snapshots`
- `POST /api/profile-backup/v1/snapshots/rollback`
- `GET /api/profile-backup/v1/export/json`
- `GET /api/profile-backup/v1/export/zip`
- `POST /api/profile-backup/v1/import/preview`
- `POST /api/profile-backup/v1/import/apply`

## Compatibility

| Component | Target |
| --- | --- |
| DSH | 0.4.0-rc.1 |
| XWorkmate | v1.2.7 |
| Node.js | >=22.0.0 |
| Desktop | Local host |
| Cloud-Web | No standalone web support claimed |

## License & Compliance

[Apache-2.0](./LICENSE) + [MITNC-1.0](./LICENSE-MITNC-1.0). The addendum restricts certain parties and applies only to Shipyard original work and modifications. Those terms are source-available. Upstream licenses remain intact.

**No-Anthropic**. The package has no Anthropic SDK or model dependency and does not require Claude Code.

## About XWorkmate


Powered by [XWork Technologies 官网](https://xworktech.com/)

[XWorkmate](https://xworktech.com/products/xworkmate/) is a DeepSeek Harness distribution. This plugin targets XWorkmate v1.2.7 and DSH 0.4.0-rc.1.

Desktop · Apache-2.0 + MITNC-1.0 · No-Anthropic
