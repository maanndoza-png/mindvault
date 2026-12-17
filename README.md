# MindVault — deploy notes

No build step. Upload these 4 files to the root of any static host:

- `index.html`, `manifest.json`, `sw.js`, `icon.png`

**Cloudflare Pages / Netlify:** drag-and-drop this folder in the dashboard ("Deploy manually" / "Deploy site").
**GitHub Pages:** push the files to a repo, then Settings → Pages → Deploy from branch (root).

Notes
- Must be served over HTTPS for the service worker, install prompt, mic and notifications to work (all three hosts do this).
- Ad slot: paste your AdSense / affiliate code where the `AD BANNER SLOT` comment is in `index.html`.
- Reminders ring while the app is open (or in a recently-used tab). Browsers don't let a website ring alarms when fully closed without a push server.
- When you change files, bump `CACHE = 'mindvault-v1'` in `sw.js` so installed copies update.
