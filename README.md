# Portfolio website

This repository contains a React/Vite frontend in `frontend/` and an Express API in `server/`.

## Run locally

Requirements: Node.js 22.13 or newer and npm.

1. Copy `server/.env.example` to `server/.env` and set a long random `JWT_SECRET`.
2. Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_URL=http://localhost:5000`.
3. In one terminal run `npm run start:backend` from the repository root.
4. In another terminal run `npm run dev` from the repository root.

The frontend is served at the Vite URL shown in the terminal. The API health endpoint is `http://localhost:5000/api/health`.

## Deploy to cPanel

The frontend is a static site. Build it and upload the **contents** of `frontend/dist/` to the domain's document root (often `public_html`). The included `.htaccess` supports React routes on Apache.

Set these GitHub repository variables before using the FTP workflow:

- `VITE_SITE_URL`: `https://www.jayabageshwarischool.site` (also the workflow default).
- `VITE_API_URL`: the public HTTPS URL where the API is reachable, such as `https://api.example.com`.
- `FTP_SERVER_DIR`: the cPanel destination directory, such as `/public_html/`.

Add these GitHub repository secrets:

- `FTP_SERVER`: the cPanel FTP hostname.
- `FTP_USERNAME` and `FTP_PASSWORD`: an FTP account limited to the site directory.

Push to `main` to build and upload the frontend with GitHub Actions. The FTP workflow only deploys the frontend; it does not install or run the API.

For the admin features and contact form, create a cPanel Node.js application for the `server/` directory. Use Node.js 22.13 or newer, set the startup file to `src/server.js`, install dependencies with `npm ci`, and configure `JWT_SECRET`, `CLIENT_URL`, `GMAIL_USER`, and `GMAIL_APP_PASSWORD` as application environment variables. Set `CLIENT_URL` to the frontend's HTTPS origin. Point `VITE_API_URL` at the public URL assigned to that Node application, then rebuild and redeploy the frontend. Ensure the application can write to `server/src/database/` and `server/uploads/`; these directories hold the live SQLite database and uploaded media.

On first launch, create the administrator through the app's setup flow. Keep `.env` files, the live database, and uploaded files out of Git. Back up the database and uploads from cPanel separately.

## Build locally

Run `npm run build` from the repository root. The static site is written to `frontend/dist/`.
