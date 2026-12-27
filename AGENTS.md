# AGENTS.md

Interactive 3D New Year tree ("Ёлка желаний") — Next.js 16 App Router, React 19, React Three Fiber. Visitors hang text wishes as 3D tags; `/admin` moderates them. All UI copy is Russian (hardcoded, no i18n layer).

## Commands

- Package manager: **pnpm** (`packageManager: pnpm@12.3.4`). `pnpm install` then `pnpm dev`.
- Only scripts: `dev`, `build`, `start`. No lint/test suite.
- Typecheck separately: `pnpm exec tsc --noEmit` — `next.config.mjs` sets `typescript.ignoreBuildErrors: true`, so `next build` will NOT catch type errors.
- Run `pnpm build` to verify production build; `next dev` is enough for UI work.

## Required environment

- `DATABASE_URL` — PostgreSQL connection string (used by `lib/db/index.ts`).
- `ADMIN_PASSWORD` — enables `/admin`; ignored if shorter than 8 chars. HMAC signing key is derived from it, so changing the password invalidates all existing sessions.
- `.env*` is gitignored and no `.env.example` exists.

## Database

- Drizzle ORM (`drizzle-orm/node-postgres` + `pg`), schema in `lib/db/schema.ts`: single table `wishes`.
- **No migrations and no drizzle-kit.** `ensureSchema()` in `lib/db/index.ts` runs an idempotent `CREATE TABLE IF NOT EXISTS` on the first repo call. If you change `schema.ts`, update that DDL manually too.

## Architecture

- `app/page.tsx` server-loads wishes (`getPublicWishes`) and passes them to client `components/wish-app.tsx`, which polls `/api/wishes` with SWR every 4s.
- API: `GET/POST /api/wishes` (`app/api/wishes/route.ts`), `DELETE /api/wishes/[id]` (admin only). Admin server actions (`login`/`logout`/`removeWish`) live in `app/admin/actions.ts`; admin panel also deletes via `removeWish`.
- All wish CRUD goes through `lib/wishes-repo.ts`. It keeps a 2s per-instance cache (`getPublicWishes`); call `invalidateWishCache()` after any write or mutations won't show for up to 2s. Public list is capped at 400; client renders max 140 tags desktop / 45 mobile.
- Tag placement (`positionX/Y/Z`, `rotation`) is computed **server-side** in `lib/placement.ts` using tree geometry constants from `lib/tree-shape.ts`. Never compute positions on the client or bypass `createWish`.
- `TreeScene` (`components/tree/`) is loaded with `dynamic(..., { ssr: false })` and wrapped in `SceneErrorBoundary`; keep it client-only — Three.js/R3F must not run during SSR. `components/tree/` files other than `tree-scene.tsx` are meshes/decorations (e.g. `decorations.tsx`, `fir-tree.tsx`, `wish-tag.tsx`); `camera-rig.tsx` exposes `SceneApi` via ref (focus/zoom/reset).
- `lib/admin-auth.ts`, `lib/request.ts`, `lib/wishes-repo.ts`, `lib/db/index.ts` import `server-only` — don't import them from client components.

## Submission rules (don't break these)

- POST body is validated by `wishInputSchema` (`lib/validation.ts`): normalizes/strips invisible chars, rejects URLs, max lengths in `lib/types.ts` (24/300).
- Anti-bot contract with the form: fields `website` (honeypot, must be empty) and `elapsed` (ms since dialog opened; server rejects < 2500ms with 429). The client form (`components/wish-form-dialog.tsx`) sends both — keep them when touching the API.
- Rate limits live in `lib/wishes-repo.ts` (`checkRateLimits`: 45s per IP, 5/hour per IP, 120/min global, no duplicate message by the same IP within 1 hour) plus in-memory burst limiter in `lib/request.ts`. Cross-site requests (`Sec-Fetch-Site: cross-site`) are rejected. IPs are stored only as salted SHA-256 hashes; `getClientIp` trusts `x-vercel-forwarded-for` / `x-real-ip` before `x-forwarded-for`.

## UI / styling

- Tailwind CSS v4 (no `tailwind.config`; tokens in `app/globals.css`), shadcn config in `components.json` with style `base-nova` built on **`@base-ui/react`** (not Radix). Don't assume Radix APIs; check existing `components/ui/*` and `components.json` before adding components.
- Icons: `lucide-react`. Toasts: `sonner`. Path alias `@/*` from repo root.
- Custom fonts are loaded via `next/font/google` in `app/layout.tsx` (Cyrillic subsets).
- Admin cookie uses `SameSite=None; Secure` in development (needed for v0 cross-site iframe preview); `Strict` in production. Keep `secure: true` or the cookie breaks.
- Ambient sound (`hooks/use-ambient-sound.ts`) is procedural WebAudio (no audio files) and must stay off by default.
