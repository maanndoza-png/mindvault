# MindVault — deploy notes

No build step. Upload these 4 files to the root of any static host:

- `index.html`, `manifest.json`, `sw.js`, `icon.png`

**Cloudflare Pages / Netlify:** drag-and-drop this folder in the dashboard ("Deploy manually" / "Deploy site").
**GitHub Pages:** push the files to a repo, then Settings → Pages → Deploy from branch (root).

Notes
- Must be served over HTTPS for the service worker, install prompt, mic and notifications to work (all three hosts do this).
- Ad slot: paste your AdSense / affiliate code where the `AD BANNER SLOT` comment is in `index.html`.
- Push alarms (app closed) come from the Supabase function `send-alarms`, run every minute by pg_cron. On iPhone they need the app added to the Home Screen (iOS 16.4+) and turned on in Settings.
- When you change files, bump `CACHE = 'mindvault-vN'` in `sw.js` so installed copies update.

## Affiliate links

Share `https://maanndoza-png.github.io/mindvault/?ref=CODE`. The first code opened on a device is kept for 90 days and sent when that person creates an account.
The Supabase function `signup` (source in `supabase/functions/signup`, JWT verification off) records the sign-up in Lighthouse. MindVault has no payments, so only referrals are counted.
