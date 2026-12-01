# Project memory

## Product intent & audience

- App with an AI coach feature, saved profiles, and practice history.
- Profiles can be created or imported.

## Brand personality & voice

- Not yet inferred from current context.

## Visual design & UX direction

- Styles loaded via JS entry → master stylesheet → individual files (layout, components, coach card, dark theme).
- Dark theme support included.
- No traditional `<link>` style tags in HTML; relies on bundler.

## Decisions, constraints & rationale

- Vite is the bundler/dev server; `npm run dev` serves at `localhost:5173`, `npm run build` outputs `dist`.
- Backend is **Supabase** (hosted Postgres); frontend reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (anon key) from env.
- Env settings should be placed in `.env.local` (already gitignored; safe for public anon key). Never use service-role key in frontend.
- Env vars load only at Vite startup — dev server must be restarted after `.env.local` changes.
- "An internet connection is required to create or import a profile" error is triggered by missing/unreachable Supabase config, not actual offline status.
- Profile creation, AI coach, and practice history all share the same hosted Supabase DB; test data is real data.
- Static file servers (e.g. VS Code Live Server) will not work — styles and imported packages require the bundler to resolve.
- `npm install` required after cloning before running dev server.

## Open questions & assumptions

- Assumes Node.js/npm available in the local environment.
- App domain/audience details not yet surfaced beyond coach, profiles, and practice history.
- Brand voice, typography, color palette, and spacing system not yet inferred.
- Whether a local/throwaway Supabase project workflow is supported or documented is unconfirmed.