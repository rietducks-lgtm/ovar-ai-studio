# OVAR AI STUDIO

OVAR AI STUDIO is a mobile-friendly image creation and editing app.

## Hosting requirement

The frontend and `/api/generate` serverless endpoint must be deployed together on a serverless host such as Vercel. GitHub Pages is static hosting and cannot run the private API endpoint.

## Required Vercel environment variables

Set these in Vercel → Project → Settings → Environment Variables:

- `OPENAI_API_KEY`: your OpenAI API key. Keep this server-side only.
- `OVAR_ACCESS_CODE`: create a separate, long, private access code for your own studio use. It is requested in the browser and kept only for the current tab session.

Never put either value in `app.js`, `index.html`, or any other public file. The GitHub Actions repository secret is not automatically available to a Vercel function.

After adding or changing environment variables, redeploy the Vercel project.

## Features

- Text-to-image generation using the OpenAI Images API.
- Image editing from a user-uploaded PNG, JPG, or WEBP.
- Photorealistic, cinematic, anime, 3D, fashion editorial, and fantasy styles.
- Portrait, vertical, square, and landscape output sizes.
- Generated images can be downloaded to the device.

## Important launch safeguards

This first backend version uses an access code as a basic private-use gate. It is not a complete public-user authentication, rate-limiting, or billing system. Do not share the access code or launch publicly until proper authentication, durable rate limits, abuse monitoring, storage, and cost controls are added.

There is no real credit ledger, login, payment system, or video-generation endpoint yet. Do not advertise credits or accept payments until those systems are implemented and tested.

## Local development

Use Node.js 20 or newer and the Vercel CLI. Run `vercel dev` after setting the two environment variables in a local, untracked `.env.local` file. Never commit `.env.local`.
