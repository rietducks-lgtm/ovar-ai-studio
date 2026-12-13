# OVAR AI STUDIO

OVAR AI STUDIO is a mobile-friendly image creation and photo-editing web app deployed on Vercel.

## Current image-generation flow

- The browser sends a prompt and, optionally, a PNG/JPEG/WebP reference image to `/api/generate`.
- The Vercel serverless function calls the OpenAI Images API. The API key is never placed in browser code.
- New images default to `gpt-image-2.6-flare`; photo edits default to `gpt-image-2.6-sunburst`.
- `OPENAI_IMAGE_MODEL` can override the default model in Vercel.
- The API applies the standard `auto` moderation setting.
- Uploaded reference images are limited to 3 MB so the base64 request stays within Vercel Function request limits.

## Required Vercel environment variables

Add these under Project Settings → Environment Variables:

| Name | Value |
| --- | --- |
| `OPENAI_API_KEY` | Your OpenAI API key. Keep it private; never add it to frontend files or GitHub. |
| `OVAR_ACCESS_CODE` | A long, unique private access passphrase for this early private beta. |

Optional:

| Name | Value |
| --- | --- |
| `OPENAI_IMAGE_MODEL` | `gpt-image-2.6-flare` or `gpt-image-2.6-sunburst` |

Apply the required variables to Production (and Preview if you test preview deployments), save them, and redeploy. Vercel environment-variable changes do not affect deployments that already exist.

## Current limitations — not yet production-ready

- The access code is a shared private-beta gate, not individual user authentication.
- There is no persistent user database, gallery, credit ledger, payment integration, or durable rate limiter yet.
- Generated images are returned to the browser as base64 data; persistent private storage should be added before a public launch.
- Video generation is not connected. OpenAI's Videos API and Sora 2 API were shut down on September 24, 2026, so video requires a separate supported provider.
- Do not sell credits or accept customer payments until authentication, durable rate limits, moderation workflows, storage, verified payment webhooks, refunds, and legal pages are implemented and tested.

## Recommended production roadmap

1. Private image-generation beta with a server-side OpenAI key.
2. Individual accounts and database-backed job/credit records (for example, Supabase Auth + Postgres with Row Level Security).
3. Private object storage for uploaded and generated images (for example, Vercel Blob).
4. Durable rate limits, per-user quotas, abuse monitoring, and cost controls.
5. A separately integrated video provider, selected after testing output quality, pricing, licensing, and safety.
6. South African payment integration (for example, Paystack or Yoco) with server-side verification and signed webhooks before granting credits.
7. Privacy policy, terms, acceptable-use policy, refund policy, deletion/export workflows, and production security review.

## Local preview

Open `index.html` in a browser for the static UI. The API route requires Vercel Functions or a compatible local server and the environment variables above.
