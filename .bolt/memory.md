# Project memory

## Product intent & audience

- App with an AI coach feature and saved profiles functionality.

## Brand personality & voice

- Not yet inferred from current context.

## Visual design & UX direction

- Styles loaded via JS entry → master stylesheet → individual files (layout, components, coach card, dark theme).
- Dark theme support included.
- No traditional `<link>` style tags in HTML; relies on bundler.

## Decisions, constraints & rationale

- Vite is the bundler/dev server; `npm run dev` serves at `localhost:5173`, `npm run build` outputs `dist`.
- Database settings read from `.env`; Vite picks these up automatically.
- Static file servers (e.g. VS Code Live Server) will not work — styles and imported packages (DB library) require the bundler to resolve.
- `npm install` required after cloning before running dev server.

## Open questions & assumptions

- Assumes Node.js/npm available in the local environment.
- App domain/audience details not yet surfaced beyond AI coach and saved profiles.
- Brand voice, typography, color palette, and spacing system not yet inferred.