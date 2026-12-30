# CanaresAI Superadmin

Admin app for the CanaresAI backend: tenants, accounts, Twilio and Plivo numbers, billing and logs.

## Run locally

    cp .env.example .env
    npm install
    npm run dev

## Deploy on Render (static site)

1. Push this folder to its own repository.
2. Render > New > Static Site. Build `npm install && npm run build`, publish `dist`.
3. Set `VITE_API_BASE_URL` to the backend address.
4. On the backend service set `SUPERADMIN_EMAILS` to your login email, add this site's address to
   `CORS_ALLOWED_ORIGINS`, and redeploy.
