# Aceso Frontend

React SPA for the [Aceso](../aceso_backend) personal training & health backend: gym (exercises, routines, workout calendar), running (training plans, schedule, Strava activities), health (daily summaries, samples, sleep, Garmin, JSON import) and planner (agenda, habits, tasks, events, Google Calendar).

## Stack

Vite 8 · React 19 · TypeScript · React Router 7 (data router) · TanStack Query 5 · openapi-fetch + openapi-typescript · react-hook-form + zod 4 · Tailwind CSS 4 · date-fns · Recharts · Vitest + Testing Library + MSW · oxlint.

## Setup

Requirements: Node 22+, npm 11+, and the backend running on `http://127.0.0.1:8000`.

```bash
npm install
cp .env.example .env.local   # optional, defaults work for local development
npm run dev                  # http://localhost:5173
```

### Environment variables

| Variable       | Default                  | Used by       | Purpose |
| -------------- | ------------------------ | ------------- | ------- |
| `VITE_API_URL` | `/api`                   | browser build | Base URL for API calls. Relative values resolve against the page origin. |
| `BACKEND_URL`  | `http://127.0.0.1:8000`  | dev server    | Target of the `/api` dev proxy (not exposed to the bundle). |

### Dev proxy

In development `vite.config.ts` proxies `/api/*` to `BACKEND_URL` and strips the `/api` prefix (`/api/gym/exercises` → `/gym/exercises`), so calls are same-origin. In production either serve the SPA behind a reverse proxy that does the same, or point `VITE_API_URL` at the API origin (e.g. `https://api.aceso.luifereduardoo.com`) and list the SPA origin in the backend's `CORS_ORIGINS` (use an explicit origin list: `*` makes the backend echo any origin, which is not recommended while credentials are allowed). Every call is sent with `credentials: 'include'` so the httpOnly refresh cookie reaches `/auth/login`, `/auth/refresh` and `/auth/logout`; the SPA and API must share a site (same registrable domain) for the `SameSite=Lax` cookie to be sent.

### API types (`gen:api`)

`openapi.json` is the committed codegen source, exported from the backend app:

```bash
cd ../aceso_backend && uv run python -c "import json; from aceso.main import app; print(json.dumps(app.openapi(), indent=2))" > ../aceso_frontend/openapi.json
cd ../aceso_frontend && npm run gen:api   # writes src/shared/api/schema.d.ts
```

`openapi-typescript` 7 declares a TypeScript 5 peer; `package.json` overrides it to the project's TypeScript 6, which works for generation.

## Scripts

| Script              | What it does |
| ------------------- | ------------ |
| `npm run dev`       | Vite dev server with the API proxy |
| `npm run build`     | Typecheck (`tsc -b`) and production build |
| `npm run typecheck` | `tsc -b` only |
| `npm run lint`      | oxlint |
| `npm test`          | Vitest (watch); `npm test -- --run` for a single run |
| `npm run gen:api`   | Regenerate API types from `openapi.json` |
| `npm run preview`   | Serve the production build |

## Architecture

Screaming, feature-first layout. Each feature owns its adapter (API), state (query hooks), UI and pages; `shared` holds what is feature-agnostic.

```
src/
  app/          router (routes.ts), providers, app shell, protected routes, not-found
  shared/
    api/        openapi-fetch client (bearer, 401 → refresh → retry), session calls (refresh/logout), ApiError normalization, generated schema
    auth/       in-memory access-token store, JWT lifetime decoding
    lib/        dates, formatting, zod form helpers, query client, lazy-route helper
    ui/         atoms & molecules: Button, Input, Select, Textarea, Checkbox, Modal, Card, Spinner,
                EmptyState, ErrorMessage, DateRangePicker, DataTable, ConfirmButton, QueryBoundary, WeekdayPicker,
                MonthCalendar, MonthNavigator…
  features/
    auth/       login, register, AuthProvider/useAuth
    gym/        exercises (+ photos, per-exercise history, animated catalog, working weight), routines (ordered targets, weekdays, apply to date), sessions calendar (one-click week planning, celebration on finishing) & detail (sets, intervals, weight suggestions)
    running/    plans + planned runs, schedule, activity linking, activities, Strava
    health/     dashboard: summaries table/charts, samples chart, sleep, Garmin, JSON ingest
    planner/    agenda month view, habits (check-ins, streak stats), tasks, New Year's resolutions (per year, optional measurable target), events, Google Calendar
  test/         MSW server, render helper, setup
```

Per feature:

- `api/` — typed functions over the shared client (the adapter to the backend). Nothing else talks HTTP.
- `hooks/` — TanStack Query hooks with stable query keys (`gymKeys`, `runningKeys`, `healthKeys`, `plannerKeys`); mutations invalidate the keys they affect.
- `components/` — *containers* (`*Container`, panels) own hooks and state; *presentational* components (forms, lists, tables, charts) only take props.
- `pages/` — thin route entry points, lazy-loaded per route.

Cross-cutting behavior:

- **Auth**: the access JWT lives in memory only; the session itself is the backend's rotating refresh token in an httpOnly cookie. On page load `AuthProvider` calls `POST /auth/refresh` once and the route guards show a loading screen (`status: 'loading'`) until it answers, so a reload keeps the user signed in. The client adds `Authorization: Bearer …` to non-auth calls; on a 401 it runs one shared refresh (concurrent 401s wait for the same request) and retries the original request once with the new token. If the refresh is rejected the token is cleared, the query cache dropped and the guards redirect to `/login`. A timer also refreshes about 60 s before the token expires (scheduled from `exp - iat`, so device clock skew does not matter). `signOut()` calls `POST /auth/logout` (revokes the session and clears the cookie) and ends the session locally.
- **Errors**: both `{"detail": "msg"}` and FastAPI's `{"detail": [{loc, msg}]}` become one `ApiError` with `status`, a readable `message` and `fieldErrors`.
- **Exercise catalog**: `/gym/exercises/catalog` browses the backend's packaged catalog (adapted from open-exercises-3d); the search and filters live in the URL. An exercise links to an entry through `catalog_id`, either by adding it from the catalog or from the animation section of its edit dialog. Thumbnails use the user's own photo, then the catalog picture, then the initial. Animations play on demand in sessions, and start paused with `prefers-reduced-motion`. Catalog images are public, so plain `<img>` tags load them; until the backend imports them (see its `docs/exercise-catalog.md`) placeholders are shown. The credits page (`/gym/exercises/catalog/credits`) is required by the licences: keep it linked.
- **Weight suggestions**: when an exercise of a session has at least 2 completed sets above its current weight, its card asks whether to update it. The backend says what accepting changes (`target`): the session's routine, or the exercise's own `working_weight_kg` when no routine plans it. That weight also fills the first set added to an exercise. Declines are not stored by the backend; they are kept in `localStorage` per session exercise and suggested weight.
- **Celebrations**: `useCelebrate()` (confetti, skipped with reduced motion, plus a toast) runs only after the backend confirms a transition: a task done, a workout completed, a resolution achieved. Reaching the target of a resolution achieves it, so compare the status before and after.
- **Resolutions**: `/planner/resolutions` opens on next year during December and on the current year otherwise (planner timezone).
- **Week planning**: the sessions calendar fills a week in one click, from the routines' weekdays or by copying the previous week. Requests carry the browser's local date as `not_before`, so days already gone are not filled; the backend skips sessions that already exist.
- **Validation**: zod schemas mirror backend limits (name lengths, password 8–128, RPE 1–10, interval needs duration or distance, set needs a metric, planned run date within plan, ranges ≤ 366 days, samples & Garmin sync ≤ 31 days, photos JPEG/PNG/WebP ≤ 5 MB).

## Testing

Behavior-first tests with MSW mocking the backend: error normalization, client middleware (bearer, 401 handling), the auth flow (form-urlencoded login, in-memory token, session restore on reload, 401 → refresh → retry with single-flight refresh, proactive refresh, logout), exercise creation/conflict, the exercise catalog (search, adding, linking, reduced motion, image fallbacks), weight suggestions, finishing a workout, exercise history, routine weekdays, week planning, plan creation with validation, the health dashboard, and the planner (habit check-ins, tasks, resolutions, agenda, events, Google Calendar connect/sync).

## Known backend gaps

- **Strava callback does not redirect back to the SPA** — after consent the browser lands on the backend's JSON response (`{"status": "connected"}`). Return to the app and press *Sync now*.
- **Exercise photos need storage configured** on the backend (`STORAGE_BACKEND=local` with `UPLOAD_DIR`, or S3/R2 credentials); otherwise uploads fail. Photos are fetched with the bearer token and shown through object URLs.
- **No connection-status endpoints** for Strava/Garmin, so the UI cannot show whether those accounts are linked.
- **Planner days are America/Bogota** on the backend while datetime inputs use the browser's zone; "today" for habit check-ins is computed in America/Bogota.
