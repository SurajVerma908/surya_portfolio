# Portfolio website

This repository contains a React/Vite frontend in `frontend/` and an Express API in `server/`.

## Public file library

Administrators can publish PDFs, JPG/PNG/WebP/GIF images, and TXT/Markdown notes from `/admin/library`. Each upload includes a title and an academic level (School level, Higher secondary, Bachelor, or Other), and can include a description, class, subject, and material type. Use the up/down controls in the admin list to set the public display order. Visitors can browse the public `/library` page by Academic level → Class → Subject → Material type and preview photos, PDFs, and text notes in the in-app reader. Uploads are limited to 25 MB (2 MB for text/Markdown) and are stored in `server/uploads/library/`; library metadata is stored in SQLite.

## Run locally

Requirements: Node.js 22.13 or newer and npm.

1. Copy `server/.env.example` to `server/.env` and set a long random `JWT_SECRET`.
2. Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_URL=http://localhost:5000`.
3. In one terminal run `npm run start:backend` from the repository root.
4. In another terminal run `npm run dev` from the repository root.

The frontend is served at the Vite URL shown in the terminal. The API health endpoint is `http://localhost:5000/api/health`.

## Deploy to cPanel outside `public_html`

The Node.js application serves both the React frontend and the API. Keep the app files in a folder outside `public_html`, for example `/home/CPANEL_USER/suryaportfolioweb/`, with this structure:

```text
suryaportfolioweb/
  frontend/dist/       # built website
  server/              # Node.js API application
    package.json
    package-lock.json
    src/server.js
```

Create a cPanel Node.js application using Node.js 22.13 or newer, application root `suryaportfolioweb/server`, and startup file `src/server.js`. Configure its Application URL to serve the domain at its root (`https://www.jayabageshwarischool.site/`). The React files are served by Express from the sibling `frontend/dist/` directory; no frontend files need to be placed in `public_html`.

To prepare the files locally, run `npm run build` from the repository root. Upload the `frontend/dist/` folder and the backend source (`server/src/`, `server/package.json`, and `server/package-lock.json`) so they have the structure above. Alternatively, use GitHub Actions after configuring its FTP settings below. In cPanel's Node.js application terminal, run:

```sh
source /home/CPANEL_USER/nodevenv/suryaportfolioweb/server/22/bin/activate
cd /home/CPANEL_USER/suryaportfolioweb/server
npm ci
```

Configure `JWT_SECRET`, `CLIENT_URL`, `GMAIL_USER`, and `GMAIL_APP_PASSWORD` in the cPanel application settings. Set `CLIENT_URL` to `https://www.jayabageshwarischool.site`. Ensure the application can write to `src/database/` and `uploads/`; these directories hold the live SQLite database and uploaded media.

The frontend calls `/api` on its own origin, so you do not need to set a separate API URL. On first launch, create the administrator through the app's setup flow. Keep `.env` files, the live database, and uploaded files out of Git. Back up the database and uploads from cPanel separately.

### Optional GitHub FTP deployment

The workflow builds the frontend and uploads the app files to the FTP destination. Set these GitHub repository variables:

- `ENABLE_CPANEL_FTP_DEPLOY`: set to `true` only after the cPanel Node app and FTP destination are ready. This prevents pushes from uploading to an old or incorrect folder.
- `FTP_SERVER_DIR`: the app's parent directory relative to the FTP account home, for example `/suryaportfolioweb` (no trailing slash) when the FTP account home is `/home/CPANEL_USER/`. This must be outside `public_html` and writable by the FTP account.
- `VITE_SITE_URL`: `https://www.jayabageshwarischool.site` (optional; this is the workflow default).

Add these GitHub repository secrets:

- `FTP_SERVER`: the cPanel FTP hostname.
- `FTP_USERNAME` and `FTP_PASSWORD`: an FTP account whose home and permissions allow access to the app directory outside `public_html`.

After setting these values, start the first deployment from **GitHub → Actions → Deploy Portfolio Node App → Run workflow**, or push a commit to `main`. Each run uploads the frontend and backend, then updates Passenger's restart marker so cPanel reloads the Node process. If `server/package.json` or `server/package-lock.json` changes, run `npm ci` in the cPanel app terminal after deployment; FTP cannot run installation commands. If cPanel restricts the FTP account to `public_html`, create or configure an FTP account that can access the app directory. Do not share FTP passwords in chat.

## Build locally

Run `npm run build` from the repository root. The static site is written to `frontend/dist/`.
# suryaportfolioweb
