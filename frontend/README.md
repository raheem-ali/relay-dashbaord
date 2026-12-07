# Relay dashboard (Next.js 16)

The signed-in app for Relay, plus the public client approval page. It talks only to the Laravel API (`relay-api`).

## Run it

    npm install
    cp .env.example .env.local        # set NEXT_PUBLIC_API_URL to your API, default http://localhost:8000
    npm run dev                       # http://localhost:3000

Start the API first (see its README) and set `FRONTEND_URL=http://localhost:3000` in the API `.env` so the browser is allowed to call it. On the sign-in page, one-click demo logins appear when `NEXT_PUBLIC_SHOW_DEMO_LOGINS` is not `false`; they work after `php artisan migrate --seed`.

Production: `npm run build && npm start`, with `NEXT_PUBLIC_API_URL` set at build time.

## What is in it

| Area | Pages |
| --- | --- |
| Daily work | Today, Compose (images, AI captions, live preview, edit), Content calendar (week and month, drag to reschedule), Posts (drawn as they look on each network), Inbox |
| Clients | Social accounts (connect, disconnect, open each network's profile and feed), Brand brain, Tasks (Trello-style board), WhatsApp AI assistant |
| Account | Reports, Activity, Team, Plan and usage, Settings (profile, WhatsApp number, password) |
| Super admin | Overview, Accounts (suspend, plan, switch clients and connections, sign in as anyone), People, Platform activity |
| Public | Sign in, create account, client approval page (`/portal/[token]`) |

Press **Ctrl or Cmd + K** anywhere for the command menu. On phones the sidebar becomes a drawer with a bottom tab bar.

## Who sees what

Menus and buttons follow the role, and the API enforces the same rules. The super admin has a separate console and no client workspace of their own; "Open as" signs in as a person with a floating banner and an Exit button.

## Where things are

| Need | File |
| --- | --- |
| Every API call | `lib/api.ts` |
| Signed-in user, current client, toasts, impersonation | `lib/store.tsx` |
| Posts and messages shared by screens | `lib/live.tsx` |
| Menus and who sees them | `lib/nav.ts` |
| Buttons, cards, charts, modals | `components/ui.tsx` |
| Native-looking posts for each network | `components/PostPreview.tsx`, `components/social/ProfileFeed.tsx` |
| Task board | `components/tasks/Board.tsx` |
| Shell: sidebar, switcher, command menu | `components/Shell.tsx` |

## Notes

- Images come from the API (`/storage/...`). Run `php artisan storage:link` there.
- Sample illustrations (`art:flower`) stand in for photos in the demo data.
- Signing in keeps a token in `localStorage`. Move it to an httpOnly cookie if you need to harden this.
