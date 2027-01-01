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

To prepare the files locally, run `npm run build` from the repository root. Upload the `frontend/dist/` folder and the backend source (`server/src/`, `server/package.json`, and `server/package-lock.json`) so they have the structure above. In cPanel's Node.js application terminal, run:

```sh
source /home/CPANEL_USER/nodevenv/suryaportfolioweb/server/22/bin/activate
cd /home/CPANEL_USER/suryaportfolioweb/server
npm ci
```

Configure `JWT_SECRET`, `CLIENT_URL`, `GMAIL_USER`, and `GMAIL_APP_PASSWORD` in the cPanel application settings. Set `CLIENT_URL` to `https://www.jayabageshwarischool.site`. Ensure the application can write to `src/database/` and `uploads/`; these directories hold the live SQLite database and uploaded media.

The frontend calls `/api` on its own origin, so you do not need to set a separate API URL. On first launch, create the administrator through the app's setup flow. Keep `.env` files, the live database, and uploaded files out of Git. Back up the database and uploads from cPanel separately.

### Automatic cPanel deployment

After the one-time setup below, cPanel checks the public `main` branch every five minutes and deploys new commits automatically. No FTP credentials or GitHub secrets are needed. The checkout and deployment state are kept in hidden `.deploy-source/` and `.deploy-state/` folders under the app root. Deployment updates the built frontend and tracked backend source, then touches Passenger's restart marker. It never replaces `server/.env`, the SQLite database, or `server/uploads/`.

In cPanel Terminal, run this once:

```sh
APP=/home/CPANEL_USER/suryaportfolioweb
mkdir -p "$APP/.deploy-state"
git clone --single-branch --branch main https://github.com/SurajVerma908/surya_portfolio.git "$APP/.deploy-source"
/bin/bash "$APP/.deploy-source/scripts/cpanel-auto-deploy.sh"
```

Replace `CPANEL_USER` with the cPanel account name. If the first deployment succeeds, add this cron job to check for later commits every five minutes:

```cron
*/5 * * * * /bin/bash /home/CPANEL_USER/suryaportfolioweb/.deploy-source/scripts/cpanel-auto-deploy.sh >> /home/CPANEL_USER/suryaportfolioweb/server/deploy-auto.log 2>&1
```

Add it in **cPanel → Cron Jobs** (replace `CPANEL_USER`). The script uses a lock to prevent overlapping deployments. If a server dependency manifest changes, it stops and logs a message rather than modifying production dependencies or risking the running app; update dependencies in the cPanel Node.js environment before deploying that commit. GitHub Actions separately builds the frontend on pushes and pull requests to `main`.

## Build locally

Run `npm run build` from the repository root. The static site is written to `frontend/dist/`.
# suryaportfolioweb
