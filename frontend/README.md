# React + Vite

## Search setup

Copy `.env.example` to `.env.production` and set:

- `VITE_SITE_URL` to the deployed HTTPS origin (for example `https://portfolio.example`). The production build uses this for canonical links and writes `dist/sitemap.xml` and `dist/robots.txt`.
- `VITE_GSC_VERIFICATION` to the content value of the Google Search Console HTML tag. Deploy the rebuilt site, then finish verification and submit `https://your-domain/sitemap.xml` in Search Console.
- `VITE_GA_MEASUREMENT_ID` to the GA4 Measurement ID (`G-...`). This enables GA4 page views when visitors navigate public pages.

Build and deploy the frontend again after changing these values. The admin Settings page includes a **Test SEO and analytics setup** button that checks the deployed sitemap, the verification tag, and GA4 initialization.

Only configure analytics if its tracking behavior is appropriate for your visitors and local requirements.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
