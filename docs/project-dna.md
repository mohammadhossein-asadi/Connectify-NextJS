# Project DNA — Connectify-NextJS

> Verified against the source tree on 2026-11-20. This document replaces an
> earlier version that described a Next.js/Prisma/NextAuth application; none
> of those technologies are present in this repository. See
> [improvement-plan.md](./improvement-plan.md) §1.7 for the original finding.

## Project Identity

| Field | Value |
|-------|-------|
| **Project Name** | Connectify-NextJS (the directory name is historical; the app is **not** Next.js) |
| **Package name** | `react-example` |
| **Type** | Full-stack web application: Vite SPA + Express API |
| **Primary Language** | TypeScript (React 19, Express 4, Node) |
| **Package Manager** | npm (`package-lock.json` present) |
| **Module system** | ESM (`"type": "module"`) |

---

## Purpose & Problem Statement

A social feed and messaging demo: users register, follow one another, publish
posts with reactions/polls/comments, share stories, exchange direct messages,
and receive notifications. A Google GenAI endpoint drafts post copy.

The UI is English-only in the current implementation. The earlier DNA claimed
Persian/RTL, Jalali calendar, and OAuth integrations; no such code exists here.

---

## Verified Technical Stack

| Layer | Technology | Evidence |
|-------|-----------|----------|
| Client build | Vite 6.2 + `@vitejs/plugin-react` | `package.json`, `vite.config.ts` |
| UI | React 19, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide icons, Motion | `package.json`, `src/index.css` |
| Server | Express 4.21, TypeScript run via `tsx` in dev | `server.ts`, `package.json` scripts |
| Production build | `vite build` + `esbuild` bundle → `dist/server.cjs` | `package.json` `build`/`start` |
| Auth | JWT (`jsonwebtoken`) + bcrypt hashing (`bcryptjs` 3) | `server.ts` auth routes |
| Persistence | Single JSON file (`db.json`) with atomic rename on write | `server.ts` `saveDatabase()` |
| AI | `@google/genai` 2.4, server-side draft generation | `server.ts` `/api/gemini/generate-post-draft` |
| Quality gate | `tsc --noEmit` (`npm run lint`); `node --test tests/*.test.ts` (7 regression assertions) | `package.json` |

**Not present:** Next.js, App Router, Server Actions, Prisma, PostgreSQL,
NextAuth, shadcn/ui, React Query, SWR, WebSockets (`ws`/`socket.io`), OAuth.

---

## Core Features (implemented)

| Feature | Evidence |
|---------|----------|
| Registration / login / current user | `POST /api/auth/register`, `/login`, `GET /api/auth/me` |
| User search, recommendations, profiles, follow, verification requests | `/api/users/*` |
| Posts: create, delete, like, react, poll vote, comment, share, bookmark | `/api/posts/*` |
| Trending hashtags | `GET /api/hashtags/trending` |
| Stories: list, create, delete, react | `/api/stories/*` |
| Direct messages and read receipts | `/api/messages*` |
| Notifications: list, read, clear | `/api/notifications*` |
| Image upload | `POST /api/upload` |
| Analytics summary | `GET /api/analytics` |
| Health probe | `GET /api/health` (JSON, registered before the SPA catch-all) |
| AI post drafting | `POST /api/gemini/generate-post-draft` |

`db.json` currently holds five collections: `users`, `posts`, `stories`,
`notifications`, `messages`.

Client components live in `src/components/` (Feed, Messages, Explore,
Stories*, Profile, Notifications, Analytics, Settings, AuthModal, and others);
`src/App.tsx` is the root component and `src/types.ts` defines shared types.

---

## Known State / Open Work

Source of truth: [improvement-plan.md](./improvement-plan.md) §9.

- **Done:** typecheck gate (2,640 → 0 errors), deletions (§1 except this
  document), critical auth bypass (§2.0), atomic DB writes (§2.1), `trust
  proxy`, production `JWT_SECRET` guard, `$PORT` handling.
- **Open:** §2.5 CSP/HSTS, Phase 3 (`node --test` regression cases), Phase 4
  (font loading, `transition: all`, polling loop), Phases 5–6 (token layer +
  component migration), Phase 7 (features).
- **Documentation consistency (closed 2026-11-20):** `README.md` previously
  described "WebSocket-based instant messaging" and a `src/components/socket/`
  directory, neither of which exists. The feature table and architecture tree
  now match the code: REST endpoints polled every 3s (conversation) and 15s
  (feed/notifications).

---

## Development Notes

- `npm run dev` → `tsx server.ts` (Vite middleware in development).
- `npm run build` → `dist/server.cjs`; `npm start` runs the bundle.
- `npm run lint` is the typecheck gate and must exit 0 before any commit.
- Seed accounts require the documented demo password introduced with the
  auth-bypass fix; see [improvement-plan.md](./improvement-plan.md) §2.0.
