# Dashboard Code Audit & Preservation Inventory

Prepared: 16 December 2026  
Branch: `feat/dashboard-sections`  
Approval recorded: Owner approved read-only audit, implementation plan, dropping `Useful Links`, custom responsive SVG charts, gentle `NGBusSchedule` fixes (`Arr` label & arrival fetch error banner), and Next.js Data Cache (`revalidate: 86400`) + in-memory last-known-good fallback.

## Preservation Inventory

| Existing capability | Actual file / exported symbol | Trigger and dependencies | Verification | Integration action |
| --- | --- | --- | --- | --- |
| Original navbar and all its actions | `app/components/Navbar/NavBar.tsx` (`NavBar`), mounted in `app/page.tsx`, `app/portfolio/page.tsx`, `app/dashboard/page.tsx` | DaisyUI `.navbar`: left hamburger dropdown (`Home` → `/`, `Portfolio` → `/portfolio`), center logo (`/favicon.ico` → `/`), right Substack (`https://hannliew.substack.com`) & Dashboard (`/dashboard`) icons. | Source-traced & build-verified | Preserved completely unchanged; mounted once above dashboard workspace. |
| Stop search and stop selection | `app/components/BusSchedule/NGBusSchedule.tsx` (`BusSchedule`) | Fetches `https://data.busrouter.sg/v1/stops.min.json` on mount; defaults to `17099`; substring search on name/ID (top 10 results). | Source-traced & build-verified | Reused in Transport section; `selectedStop` persisted across section switches. |
| Location / nearest-stop handling | `app/components/BusSchedule/NGBusSchedule.tsx` (`handleLocateMe`) | `navigator.geolocation.getCurrentPosition` (`timeout: 10000`), Haversine distance sort, top 5 nearest stops. | Source-traced | Preserved unchanged. |
| Favourites, bookmarks and saved stops | None found in repository | No `localStorage` / `sessionStorage` usage in `app/`. | Verified not present | Not fabricated. |
| Arrival polling and rendering | `app/components/BusSchedule/NGBusSchedule.tsx` | Fetches `https://arrivelah2.busrouter.sg/?id=<id>` (`cache: "no-store"`), polls every `60000ms` via `setInterval` with `clearInterval` cleanup. | Source-traced & build-verified | Preserved; polling pauses cleanly when Transport tab is hidden (`isActive = false`) and surfaces an error banner on fetch failure. |
| Arrival states, operator colours and accessibility indicators | `app/components/BusSchedule/NGBusSchedule.tsx`, `app/components/Icons/Accessible.tsx`, `app/components/Icons/SGDoubleDecker.tsx` | Operator badges (`SBST`, `SMRT`, `TTS`, `GAS`), `next`/`next2`/`next3`, `DD` & `WAB` icons, expandable load/type row. | Source-traced & build-verified | Preserved; fixed `Arr min` → `Arr` display when `< 60s`. |
| Existing FX feed and currency selection | `app/components/Forex/Forex.tsx` (`ForexBoard`, `fetchDailyBnmRates`) | Fetches `https://api.data.gov.my/data-catalogue?id=exchangerates_daily_1130&limit=10&sort=-date`; averages `buying`/`selling` middle rate; shows `USD`, `SGD`, and selectable 3rd currency. | Source-traced & live-schema-verified | Removed from Transport view; reused in Exchange rates section alongside new MYR converter and monthly historical chart. |
| Useful Links cards | Previously in `app/dashboard/page.tsx` | Static cards (Budget, Google Drive, Whatsapp). | Source-traced | Dropped per owner approval. |
| Legacy unused bus components | `app/components/BusSchedule/BusSchedule.tsx`, `app/components/BusTime/BusTime.tsx` | Unused in routing. | Source-traced | Left untouched. |
| Theme and site styling | `app/layout.tsx`, `app/globals.css` | Fixed DaisyUI `light` theme, Geist Sans/Mono fonts. | Source-traced & build-verified | Preserved; no global overrides added. |

## Baseline Checks Recorded Before Editing

- `npx tsc --noEmit`: Passed (exit 0).
- `npm run build`: Passed (exit 0, Next.js 16.2.6 Turbopack).
- `npm run lint`: Pre-existing baseline failure (`Invalid project directory provided, no such directory: .../lint`) because `next lint` was removed in Next.js 16.
