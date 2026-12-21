# Plan2Photo marketing site

Static multi-page site (Home, Gallery, Pricing & Waitlist, About & FAQ, Guide) served by a small Node server with no dependencies. The rendering guide lives at `/guide`.

- `POST /api/waitlist` saves name, email, role and optional message as JSON lines in `DATA_DIR/waitlist.jsonl` (Railway volume mounted at `/data`).
- Public HTML pages include a floating AI Assistant. `POST /api/assistant` answers from the current Plan2Photo™ site guide.
- `/admin` shows the waitlist (protected by the `ADMIN_TOKEN` variable). Also `/admin/entries.csv` and `/admin/entries.json`. Entries can be deleted from the admin page.
- `www.plan2photo.com` redirects to `https://plan2photo.com`.

Run locally: `PORT=8080 DATA_DIR=./.localdata ADMIN_TOKEN=dev node server.js`
