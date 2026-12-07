# Relay API (Laravel 12, MySQL)

The backend for the Relay dashboard: accounts and roles, client workspaces, posts and approvals, social connections, the Trello-style task board, the WhatsApp task assistant and the platform super admin console. JSON over HTTP, Sanctum bearer tokens (7 days).

## Requirements

PHP 8.2+ with `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd` or `imagick`; Composer; MySQL 8 or MariaDB 10.6+.

## Set up

    composer install
    cp .env.example .env
    php artisan key:generate
    # create an empty database, then set DB_DATABASE / DB_USERNAME / DB_PASSWORD in .env
    php artisan migrate --seed
    php artisan storage:link          # serves uploaded images from /storage
    php artisan serve                 # http://localhost:8000

Run the scheduler, which publishes due posts and sends task reminders:

    php artisan schedule:work         # locally
    # production cron:  * * * * * cd /path/to/relay-api && php artisan schedule:run >> /dev/null 2>&1

The dashboard (`relay-dashboard`) needs `NEXT_PUBLIC_API_URL` pointing here, and this API needs `FRONTEND_URL` set to the dashboard origin (CORS).

## Logins created by the seeder

| Who | Email | Password |
| --- | --- | --- |
| Super admin | `admin@relay.test` (from `SUPERADMIN_EMAIL`) | `SUPERADMIN_PASSWORD` in `.env` |
| Owner | `owner@relay.test` | `password` |
| Manager | `manager@relay.test` | `password` |
| Editor | `editor@relay.test` | `password` |
| Solo owner (second account) | `solo@relay.test` | `password` |

Create or reset the super admin any time: `php artisan relay:super-admin --email=you@company.com --password='a-strong-password'`. **Change the demo passwords before going live.**

## Roles

| Role | Can |
| --- | --- |
| `superadmin` | Everything, on every account. Suspend or re-open accounts, switch people, clients and social connections on or off, change plans, sign in as anyone (2 hour token, shown with a banner and logged). Has no account of their own. |
| `owner` | Plan, team, everything below. |
| `manager` | Approve posts, brand rules, connect networks, add clients, manage task lists, reports, activity log. |
| `editor` | Write posts (they wait for approval), use AI, reply to messages, add and move tasks. |
| Client link | Approve or reject that client's pending posts, nothing else. |

Suspended accounts, switched-off people and switched-off clients get a clear 403 message on every call. Everything is checked on the server.

## Settings you will touch in `.env`

| Key | What it does |
| --- | --- |
| `DB_*` | MySQL connection. |
| `FRONTEND_URL` | Allowed browser origin(s) for CORS, comma separated. Also the OAuth return page (`/social/callback`). |
| `SOCIAL_DRIVER` | `dummy` (default): connections, publishing and feeds are simulated. `live`: real OAuth with the keys below. |
| `META_APP_ID/SECRET`, `X_CLIENT_ID/SECRET`, `LINKEDIN_CLIENT_ID/SECRET`, `TIKTOK_CLIENT_KEY/SECRET` | Network app credentials. Dummy values are filled in. |
| `WHATSAPP_DRIVER` | `dummy`, `cloud` or `waha` (see below). |
| `WHATSAPP_*`, `WAHA_*` | Gateway credentials and the webhook verify token. |
| `TASK_REMIND_EVERY_HOURS` | Gap between reminders for the same task (default 12). |
| `RELAY_ALLOW_SIMULATE` | Set `false` in production. It switches off the sample-message and WhatsApp simulator endpoints. |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `AI_DRIVER` | Reserved. Drafting uses built-in templates today. |

Plans, network character limits and the queue limit are in `config/relay.php`.

## Social networks

With `SOCIAL_DRIVER=dummy`, clicking Connect in the dashboard walks through the same steps as a real network (redirect, code, exchange), then stores a simulated account. Publishing records a delivery per network, and each client's Instagram, X, LinkedIn, Facebook and TikTok profile can be opened in the dashboard.

With `SOCIAL_DRIVER=live`, the authorisation URLs and token exchange in `app/Services/Social/LiveProvider.php` follow each network's documented OAuth flow **but have not been run against real apps**. Publishing and reading feeds for live accounts are **not written yet**: add them in `LiveProvider::publish()` and `::feed()`. Each network also needs its own app review (Meta, TikTok and LinkedIn approvals take time). Register `FRONTEND_URL/social/callback` as the redirect URI.

## WhatsApp task assistant

When a task has an assignee and a deadline, the AI:

1. messages the assignee when the task is assigned,
2. reminds them as the deadline gets close and again when it is overdue (and posts a per-task message in the client's WhatsApp group, saying when it expires),
3. reads their replies and acts on the client's board: `done`, `after 2 days`, `tomorrow`, `next week`, `friday`, `dec 12`, `extend by 2 days`, `delete the task`, `what's pending?`, `#12 tomorrow`. In a group, "it" means the task the assistant mentioned last. Unclear messages get a question back, and ambiguous ones ("after 1 day or delete") change nothing.

Understanding replies uses plain rules (`app/Services/Tasks/IntentParser.php`), so it costs nothing. Everything is stored in `whatsapp_messages` and shown on the dashboard's WhatsApp page, which also has a simulator.

Choose how messages travel with `WHATSAPP_DRIVER`:

| Driver | Cost | Groups | Notes |
| --- | --- | --- | --- |
| `dummy` | Free | Simulated | Nothing leaves your server. Use it to try everything. |
| `cloud` | Meta's official API. Replies within 24 hours of a person's message are free, messages you start need an approved template and are billed by Meta. | Meta's Groups API, limited availability | Set `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`. Point the webhook at `https://your-api/api/whatsapp/webhook` with `WHATSAPP_VERIFY_TOKEN`. |
| `waha` | Free (self-hosted, open source) | Yes | Drives a normal WhatsApp account, which **WhatsApp's terms do not allow** for automation. The number can be banned. Use a dedicated number. Set `WAHA_URL`, `WAHA_API_KEY` and add the webhook above in WAHA. |

Both gateway drivers are written to each service's documentation but **have not been run against the live services**. Team members add their number under Settings; the group id goes on the client's WhatsApp page.

## Tests

    php artisan test

40 feature tests cover accounts and roles, brand rules, approvals, plan limits, AI credits, the client link, social connection flow, media upload, publishing, the task board, WhatsApp parsing, reminders, webhooks, and every super admin switch. They run on SQLite in memory by default and also pass on MySQL.

## Endpoints

All paths start with `/api`. Errors are always `{ "error": "message" }`.

| Area | Paths |
| --- | --- |
| Auth | `POST register`, `login`, `logout`, `account/password`; `PUT me/profile`; `GET me` |
| Account | `POST account/plan` (owner), `GET/POST/DELETE team` (owner) |
| Clients | `POST workspaces`, `GET/PUT ws/{id}/brand` |
| Posts | `GET/POST ws/{id}/posts`, `PUT posts/{id}`, `POST posts/{id}/decide|retry`, `DELETE posts/{id}`, `POST ws/{id}/media` |
| Social | `GET ws/{id}/social`, `POST ws/{id}/social/{network}/connect`, `POST oauth/exchange`, `DELETE ws/{id}/social/{network}`, `GET ws/{id}/social/{network}/feed` |
| Tasks | `GET ws/{id}/board`, `POST ws/{id}/lists|lists/reorder|tasks`, `PATCH lists/{id}|tasks/{id}`, `POST tasks/{id}/move`, `DELETE lists/{id}|tasks/{id}` |
| WhatsApp | `GET/POST whatsapp/webhook` (public), `GET/PUT ws/{id}/whatsapp`, `POST ws/{id}/whatsapp/simulate|remind-now` |
| Inbox, AI, reports | `GET ws/{id}/inbox`, `POST messages/{id}/reply`, `POST ai/caption|reply|plan|seo`, `GET ws/{id}/report` |
| Client link | `GET portal/{token}`, `POST portal/{token}/{post}` |
| Super admin | `GET admin/overview|activity|accounts|accounts/{id}|users|workspaces`, `POST admin/accounts/{id}/status|plan`, `admin/users/{id}/active|impersonate`, `admin/workspaces/{id}/active`, `admin/connections/{id}/status` |

## Not built yet

Billing (plans change without charging), email invitations (the owner shares a temporary password), real network publishing, a real language model for drafting, password reset by email.
