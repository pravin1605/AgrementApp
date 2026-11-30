# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Use it on phone + laptop (PWA)

The app is a Progressive Web App: after the first visit it can be installed like a normal app and works offline.

1. Build it once: `npm run build` (creates the `dist` folder).
2. Put the `dist` folder online (free): drag & drop it on https://app.netlify.com/drop (or use Vercel / GitHub Pages / Cloudflare Pages).
   Phones only allow "install" over **https**, which these hosts give you automatically.
3. Open the web address on your phone:
   - **Android (Chrome):** menu ⋮ → *Install app* (or tap the *Install app* button inside the tool).
   - **iPhone (Safari):** Share button → *Add to Home Screen*.
   - **Laptop (Chrome / Edge):** click the install icon at the right of the address bar.
4. To update later: run `npm run build` again and upload the new `dist` folder to the same site. Installed apps refresh themselves the next time they are opened online.

Nothing is stored on the server: the form data stays on the device and is not saved after you close the app.

### Hosting on Cloudflare Pages
Option A – upload: Cloudflare dashboard → Workers & Pages → Create → Pages → *Upload assets* → upload the `dist` folder.
Option B – GitHub: connect the repo, Build command `npm run build`, Build output directory `dist`.
`public/_headers` is included so the service worker and manifest are served correctly.
