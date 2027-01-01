# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Satu DMB ("DMB Satu") is a hotel property management desktop app (front office, POS/transactions, inventory, employees, reports, channel manager, door lock cards) for PT Damai Nusa Abadi. It is Electron + React 19 + MUI 7, built with electron-vite, in plain JS/JSX. UI text, many comments and log messages are in Indonesian; keep new user-facing strings in Indonesian.

## Commands

```bash
npm install          # postinstall runs electron-builder install-app-deps
npm run dev          # electron-vite dev
npm run build        # compile to out/ (no installer)
npm start            # preview the compiled build
npm run lint         # eslint --cache .
npm run format       # prettier --write .
npm run build:unpack # unpacked app, for testing packaged paths
npm run build:win    # installer; also bumps the patch version in package.json first
```

There is no test framework or test script. Check changes with `npm run lint`, `npm run build` and by running the app.

`build:win`, `build:mac` and `build:linux` all run `bump-version`, so they modify `package.json`.

Packaging settings come from the `build` key in `package.json`. electron-builder uses it in preference to `electron-builder.yml` (and `dev-app-update.yml` holds a placeholder URL), so editing the yml has no effect on builds. Auto-update publishes to and reads from the private GitHub repo `DMBMaster/frontend_dmbapp_desktop`; the feed is set in code in `src/main/services/updater.service.js`.

## Process layout

- `src/main/`: `index.js` only wires things up. IPC handlers are in `ipc/*.ipc.js`, the logic behind them in `services/`.
- `src/preload/index.js`: the whole renderer-facing surface, exposed as `window.api`. A new native capability needs a service, an `ipcMain.handle` registered from `main/index.js`, and an entry here.
- `src/renderer/src/`: the React app. `@` and `@renderer` both alias this directory. `jsconfig.json` lists more aliases (`@services`, `@pages`, ...) that Vite does **not** configure, so don't use them.

Native integrations:

- **Lock card encoder**: `CardEncoder.dll` in `resources/cardware/{32,64}` is called through `koffi` (`services/cardEncoder.service.js`, exposed as `window.api.ce`). Windows only.
- **TTLock/Sciener cloud**: HTTP calls made from the main process (`services/sciener.service.js`, `window.api.sciener`).
- **Thermal printer**: `ipc/printer.ipc.js`.
- **Audit log** for lock card actions: see `docs/lock-card-log-api.md`.

## Runtime config

`resources/assets/config/config.json` is read at runtime through `window.api.getMyConfig()` and held in the zustand store `store/configProvider.jsx`. It is shipped as a plain file next to the app (`process.resourcesPath` when packaged), so it can differ per installation. It provides the backend base URLs and printer settings.

## Renderer architecture

**Routing.** `App.jsx` uses a `MemoryRouter`, so there is no URL bar and a reload returns to `/`. Routes are declared in `routes/appRoutes.jsx` (page components re-exported from `pages/index.js`); `renderRoute` picks the layout from `protected` and `path`. The sidebar is not built from this file alone: menu entries come from the user's role modules returned by the backend (`services/sidebarService.js`, cached in `localStorage.sidebar_cache`) and are matched against route paths. `testingRoutes` in `utils/config.js` exposes pages from the title bar menu.

**Permissions.** `usePermissions(userRole)` (`store/usePermission.jsx`) matches the current pathname against the role's module `link`s, so a route path must equal the backend's link for its actions to be enabled.

**Pages.** Each feature is `pages/<area>/<feature>/index.jsx` (view) with `hook/use*.jsx` (state, handlers, TanStack Table columns) and optionally `components/`.

**Services are hooks in disguise.** `services/*Service.js` are factory functions (`const productService = ProductService()`) that call `useAxiosInstance*()` internally, which uses router and notifier hooks. Call them only at the top level of a component or custom hook. Code outside React uses `createStandaloneAxios*()` from the same files.

**Three API clients** in `api/`, one per backend:

| File | Config key | Backend |
|---|---|---|
| `axiosInstance.js` | `API_URL` | main API |
| `axiosInstanceB.js` | `API_URL_B` | merchant API |
| `axiosInstanceCM.js` | `API_URL_CM` | channel manager |

The three are near copies (auth header, 401 logout, logging, Discord error reporting, toast per status), so a change to error handling usually has to be made in each. Their behaviour has already drifted in places (403 and 500 handling), so compare before copying.

**State.** Session data lives in `localStorage` (`token`, `userLogin`, `userId`, `outletGuid`, `outlets`, `selectedOutlet`, `sidebar_cache`). `utils/config.js` reads `userData`, `userRole` and `selectedOutlet` **once at module load**, which is why login, logout and outlet switching call `window.location.reload()`. Redux (with redux-persist) holds only theme customizer settings; zustand holds config and network status.

**Offline support.** Services such as `productService.js` cache GET results in Dexie (`config/localdb.js`) keyed by `outlet_guid`, fall back to the cache when offline or on error, and queue writes in `pending*` tables. Online status comes from the main process (`services/network.service.js`) into `store/networkStore.js`. New tables require bumping the Dexie `version()`. Separate Dexie databases are in `db/`.

**Error reporting.** Both processes post crashes and errors to a Discord webhook (`services/discordLogService.js`, `main/services/electronCrashLogger.service.js`). The base64-encoded URL is duplicated in `src/main/config.js` and `src/renderer/src/utils/config.js`; `node scripts/obfuscateWebhook.js <url>` regenerates the array.

## Style

Prettier: single quotes, no semicolons, 100 columns, no trailing commas. `components/ui/forms/form-elements/` is largely template demo code; check that a component is actually imported before editing it.
