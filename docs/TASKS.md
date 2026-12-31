# Project Tasks & Session Memory (`docs/TASKS.md`)

> Resume any fresh chat or switch AI tools with:
> `Read AGENTS.md and docs/TASKS.md, then continue the next task.`
>
> **Rule:** Never update this file without explicit user confirmation.

---

## Project Snapshot
- **Project Name:** `HRMS Admin Panel` (`hrms_new_theam`)
- **Branch:** `premiaum-theam-nextjs`
- **Next.js Root:** `src/` *(Next.js 15.5.31 App Router + TypeScript 5.8.3 + Tailwind CSS v4)*
- **Legacy Views:** `src/pages_astro/`, `src/legacy_pages/` *(renamed from `src/pages/`)*, `src/Router/`, `src/Store/`
- **Design Tokens:** `src/app/globals.css` (`#1F7494` primary, `#134E65` dark, `#EAF4F8` soft light, `#F6F8FA` canvas, `--border-theme-soft`, `--border-theme-menu`)
- **Font:** `Manrope` (`next/font/google` in `src/app/layout.tsx`, SemiBold `600`)
- **Sidebar / Header:** Compact `212px` sidebar (`LuCalendarOff` Leave icon, full logout card) + unified `72px` header with auto `← Back` on inner pages
- **Performance:** Global `Spinner` ONLY on first boot (`bootLoading && !bootDone`); `TopProgressBar` + per-slice `TableSkeleton` + `STALE_MS = 15s` SWR cache; `Rows: 10/15/50/100` (default **`15`**); `First Load JS: 106 kB` (`next build ~12.7s`)
- **Chats Since Last `.md` Update:** `0` *(remind user every 5 chats)*

---

## In Progress
- [ ] Manual logged-in browser QA across Phase 1, 2 & 3 screens (hard refresh `Ctrl + Shift + R` at `http://localhost:3000`)

## Next Up
- [ ] Polish remaining minor pages if needed: `Birthday List`, `Add Project`, `Add Assign Task`, `Add Ticket`
- [ ] Wire unauthenticated `/forgot-password` route in `src/Router/index.js`
- [ ] Re-enable 4 Salary KPI cards in `src/pages_astro/ManageSalary/index.js` once approved
- [ ] Optional: revert temporary `--border-theme-soft` / `--border-theme-menu` border tokens if user prefers neutral borders
- [ ] Optional: share Figma screenshots for `Ticket List`, `Daily Work Update`, `Holidays`, `Saturday`, `Admin Logs` if 1:1 tweaks are needed (Figma Starter MCP limit hit after `2003:5` & `2003:177`)

## Completed
- [x] Synced root rule files (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.github/copilot-instructions.md`) & trackers *(2026-12-30)*
- [x] Migrated CRA app to Next.js 15 App Router (`src/app/[[...slug]]/page.tsx`, `next.config.ts`, `tsconfig.json`, renamed `src/pages/` → `src/legacy_pages/`) *(2026-12-30)*
- [x] Uninstalled 35 unused/junk packages (`2,110` → `359` audited), deleted unused `public/dist/` demo folders (`106MB` → `25MB`), cleared cache (`node_modules` `2.6GB` → `704MB`), dynamic-imported `exceljs`/`jspdf`/`jspdf-autotable` *(2026-12-30/31)*
- [x] Built shared UI & SWR foundation: `ThemeSelect`, `TopProgressBar`, `TableSkeleton`, compact `Spinner` + `loading.tsx`, upgraded `MasterSlice.js` (`bootLoading`/`bootDone`/`bgLoadingCount`/`loadingByKey`/`lastFetched`), hover prefetch in `Slidebar` *(2026-12-31)*
- [x] **Phase 1 Complete:** Design tokens, Login/Logout, Dashboard, My Profile, Employees, Departments, Bank Details (`Rows: 10/15/50/100` `ThemeSelect`, default `15`) *(2026-12-30/31)*
- [x] **Phase 2 Complete:** Attendance (`29:5`, `29:248`, `2002:2` modals & `HD Work / Absent` label), Salary (`32:2`, `32:219`, KPI cards commented out), Leave Balance (`33:323`), Comp Off Requests (`33:2`, `Invalid date` fixed), Leave List + redesigned modals + `Add Leave` page (`Eye` first, solid `#059669` `Approve` / outlined `#EF4444` `Reject`) *(2026-12-31)*
- [x] **Phase 3 Complete:** Projects (`2003:5`), Assigned Tasks (`2003:177`), Tickets, Daily Work Updates, Holidays, Saturday Schedule, Admin Logs (single-row toolbars, mobile cards, `Rows: 10/15/50/100`, default `15`, `TableSkeleton` + `STALE_MS`) *(2026-12-31)*
- [x] **Global UI & Bug Fixes:** `212px` sidebar, auto `← Back` on inner pages, single-row toolbars + `×` clear button, `.modal-header.bg-primary` `#1F7494` + `.modal-title` `#FFFFFF` overrides, `.hrms-reason-box .quill-output` border fix, `LuCalendarOff` Leave icon, dual-active accordion fix, `updateBankDetailsList` bug, `AssignTaskList` commented fetch bug, `TicketList` wrong thunk bug, `<spna>` / `class=` typos, `lodash/cloneDeep` replacement *(2026-12-31)*

## Key Decisions
- `2026-12-30`: Keep original `Constatnt.APP_LOGO` (`hrmslogo.png`), zero API endpoint or calculation changes, and `react@18.2.0` compatibility.
- `2026-12-31`: Use `ThemeSelect` (zero-dep custom portal dropdown) across all forms and `Rows:` paginators; default `15` per page app-wide (`10 / 15 / 50 / 100`).
- `2026-12-31`: Temporarily comment out the 4 Salary KPI cards per user request (keeping `payrollSummary` logic intact).
- `2026-12-31`: Solid emerald `#059669` `Approve` and outlined red `#EF4444` `Reject`/`Cancel` buttons with `[Eye]` first in Actions columns.
- `2026-12-31`: `tsc --noEmit` & `next build` verified passing (`12.7s`, `First Load JS: 106 kB`); live server running at `http://localhost:3000`.
