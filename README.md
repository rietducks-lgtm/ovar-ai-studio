# OVAR AI STUDIO — starter prototype

This is a free, installable-web-app (PWA) starter. It is designed to work as a website and can be added to an Android home screen from a supported browser.

## Run locally
Open `index.html` in a browser for a basic preview. Service-worker/offline installation requires hosting over HTTPS or localhost.

## Publish for free
1. Create a GitHub account.
2. Create a new repository named `ovar-ai-studio`.
3. Upload all files in this folder.
4. In repository Settings → Pages, deploy from the `main` branch and `/ (root)`.
5. Open the published HTTPS URL on Android Chrome and choose Install app / Add to Home screen.

## Important: prototype limitations
- The generator buttons are demo interactions only. They do not call an AI model.
- The 20 credits are demonstration credits stored only in the page; they have no monetary value.
- No login, database, payment processing, or real credit ledger is included.
- Never put secret API keys in browser JavaScript.

## Next production steps
1. Add a secure backend (server-side API routes) and user authentication.
2. Connect a permitted image-generation provider and a video-generation provider.
3. Store jobs, generated files, and balances in a database/object store.
4. Add server-side moderation and age/consent safeguards.
5. Add a payment provider that supports South African merchants and ZAR, then implement verified webhooks before crediting accounts.
6. Publish privacy policy, terms, refund policy, and content rules.

Do not accept payments until the backend, provider costs, moderation, privacy, and refund flow have been tested.
