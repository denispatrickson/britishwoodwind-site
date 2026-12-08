# British Woodwind Music Competition

Website and jury room for britishwoodwind.com, run by the Classical Saxophone Association.

- `public/` is the website (served as static files).
- `src/` is the jury room (`/jury`) and organiser panel (`/admin`): a Cloudflare Worker with a D1 database.
- `python3 build.py` builds `dist/worker.js` from `src/`. Commit `dist/` after changing `src/`.
- Cloudflare deploys every push to `main` with `npx wrangler deploy` (Workers Builds).
- Database tables: `schema.sql`. The organiser password hash and the session key are kept in the `settings` table.
