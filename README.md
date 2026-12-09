# anshu-runner

Public "runner" repo for the Anshu reel pipeline. It holds only the GitHub Actions workflow files and the Telegram Cloudflare Worker source. **The code lives in the private repo `ujjwalrajmalik-ai/anshu`**, which each workflow checks out with a read-only deploy key. The advantage of a public runner repo is free, unlimited Actions minutes and 4 vCPU / 16 GB runners.

## Status: schedules OFF
All `schedule:` (cron) triggers are commented out. Every workflow can only be started by hand (`workflow_dispatch`). Nothing runs on its own until Ujjwal approves a live run.

| Workflow | Planned schedule (commented out) | What it does |
|---|---|---|
| `anshu-daily.yml` | 02:00 IST (cron `30 20 * * *` UTC) | Build the reels for today + 2 days, upload to YouTube as private with `publishAt`, exit |
| `anshu-ig-github-enhanced.yml` | 07:00 IST | Publish today's Github Enhanced reel to Instagram via the Graph API |
| `anshu-ig-github.yml` | 18:30 IST | Publish today's GitHub reel to Instagram |
| `anshu-ig-tribute.yml` | 21:30 IST | Publish today's Tribute reel to Instagram |
| `anshu-command.yml` | none (started by the Telegram Worker) | Run one Telegram command |

These are drafts. The cloud entry point (`cloud/run_daily.py` in the private repo) is not fully wired yet.

## Telegram without a 24/7 server
`worker/telegram_worker.js` is a free Cloudflare Worker. It receives the Telegram webhook, checks the secret header and the owner allowlist, answers "Status" from a saved status file, and starts `anshu-command.yml` through the GitHub API for everything else. It is **not deployed**.

## Settings used
- Variable `ANSHU_CODE_REPO` = the private code repo (`owner/anshu`).
- Secret `ANSHU_CODE_DEPLOY_KEY` = read-only deploy key for the private code repo.
- Other secrets the drafts expect later (not set yet): `RCLONE_CONF`, `ANSHU_SECRET_TELEGRAM`, `ANSHU_SECRET_INSTAGRAM`, `ANSHU_SECRET_YOUTUBE`, `ANSHU_SECRET_GITHUB`, `ANSHU_AI_KEYS_ENV`.

## Public-repo rules
Run logs here are public. Don't upload artifacts, and keep the job output free of scripts, captions, links and personal data. GitHub masks secrets automatically. Public repos lose their scheduled workflows after 60 days without a commit.
