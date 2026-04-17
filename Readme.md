# FitPulse Pro - Advanced Fitness Web App (GitHub Pages + PWA)

This project is now optimized to run directly from **GitHub Pages** with all main files in the repository root:

- `index.html`
- `style.css`
- `script.js`
- `manifest.webmanifest`
- `sw.js`
- `analytics.json`

## What you get

- Professional advanced fitness UI
- Workout planner, BMI calculator, calorie estimator
- Hydration + habit tracking
- PWA install support
- Offline support via service worker cache
- Visitor counting compatible with static hosting (CountAPI)
- User type tracking (device/browser) + interaction analytics on the client
- Optional external server-side event forwarding using `window.FITPULSE_ANALYTICS_ENDPOINT`

## GitHub Pages deploy

1. Push to `main`.
2. Go to **Settings → Pages**.
3. Select **Deploy from a branch**.
4. Branch: `main`, folder: `/ (root)`.
5. Save and open your Pages URL.

## Notes about analytics

GitHub Pages is static-only (no Node server). For true centralized server-side logs, connect `FITPULSE_ANALYTICS_ENDPOINT` to your own backend (Cloudflare Worker, Supabase Edge Function, Firebase Function, etc.).
