# Page-Wise UI & Theme Sync Tracker (`docs/ui-tracker.md`)

> **Rule:** Never create or edit this file without explicit user confirmation. If stale, remind the user every **5 chats**.
> **Core Gate:** Every page, modal, drawer, form, table, and state (`Loading`, `Empty`, `Error`) MUST stay **100% synced end-to-end** with the project's theme tokens (`globals.css` / `theme-tokens.css`) and fonts (`next/font`).
> **Re-Test Cadence:** Full check on **first add**, then re-test every **48 hours (2 days)**.

---

## Global Theme & Structure Sync Baseline
- **Folder Structure Synced** (`stacks/nextjs/standards/folder-structure.md`): `[x] Pass` *(skeleton created alongside legacy CRA folders)*
- **Theme Token Source:** `src/app/globals.css` (`#1F7494` primary, `#134E65` dark, `#EAF4F8` soft light, `#F6F8FA` canvas)
- **Font Source (`next/font`):** `src/app/layout.tsx` (`Manrope` → `--font-sans`)
- **UI Library:** `Tailwind CSS v4` *(legacy pages still use AntD / PrimeReact / React Bootstrap)*
- **Light / Dark Mode Synced:** `[x] Yes (tokens defined)`
- **Last Global Theme Audit:** `2027-01-01` *(ExecutiveFilterBar, BrandLogo, frosted glass backdrop, SaaS toasts, PageBootLoader, EmptyState, static favicon; manual logged-in QA pending)* | **Next Due (+48h):** `2027-01-03`

---

## Page-Wise UI Summary

| Page / Module | Route | Design Ref | Theme Sync | Font Sync | Responsive (4 BP) | States (L/E/Err) | Status | Last Tested | Next Due (+48h) |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| Login | `/login` | Figma Phase 1 *(info cards)* | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `2027-01-01` | `2027-01-03` |
| Forgot Password | `/forgot-password` | Removed from Login UI | `Untested` | `Untested` | `Untested` | `Untested` | `Blocked` | `-` | `-` |
| Admin Dashboard | `/dashboard` | Figma `5:2` | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| My Profile | `/my_profile` | Figma `5:366` | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Employee List | `/user_list` | Figma `6:536` + Exec Bar | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Departments | `/departnment_list` | Figma Phase 1 + Teal Modal | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Bank Details | `/bank_details_list` | Figma Phase 1 + Teal Modal | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Attendance | `/attendance_list` | Figma `29:5`, `29:248`, Exec Bar | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Salary & Payroll | `/salary_list` | Figma `32:2`, Breakdown Modal | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Leave List & Modals | `/leave_list` | Figma `33:2` + Exec Bar | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Add Leave | `/leave_list/add_leave` | Theme sync + `BackLink` | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Comp Off Requests | `/leave_request_list` | Figma `33:2` + Exec Bar | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Leave Balance | `/leave_balance_list` | Figma `33:323` + Exec Bar | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Projects | `/list_project` | Figma `2003:5` + Exec Bar | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Assigned Tasks | `/list_assign_task` | Figma `2003:177` + Tinted Pills | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Tickets | `/list_ticket` | Phase 3 Tokens + Tinted Pills | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Daily Work Updates | `/list_daily_work_update` | Phase 3 Tokens + Exec Bar | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Holidays | `/holidays_list` | Phase 3 Border-Only Cards | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Saturday Schedule | `/saterday_list` | Phase 3 2-Col Grid | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |
| Admin Logs | `/admin_logs` | Phase 3 Tokens + EmptyState | `Pass` | `Pass` | `Needs QA` | `Pass` | `Needs Sync` | `2027-01-01` | `2027-01-03` |

*Note:* `Needs Sync` indicates code + `tsc --noEmit` + `next build` passed; manual logged-in visual verification at `375 / 768 / 1280 / 1440px` is pending (sandbox browser has no login credentials). `/forgot-password` unauthenticated route wiring is pending.

*Allowed Status values:* `Pass` | `Fail` | `Blocked` | `Untested` | `Needs Sync`

---

## Exact Pass Conditions (Per Page — Copy Block for Each New Page)

### Page: `<Page Name>` (`<route>`)
- **Reference:** `<Figma link / screenshot / none>`
- **Status:** `Untested` | **Last Tested:** `-` | **Next Due (+48h):** `-`
- **Conditions (ALL required for `Pass`):**
  - [ ] **Folder Match:** Page is thin in `app/`, UI/logic lives under `features/<module>/` (or shared `components/`)
  - [ ] **Theme Tokens Only:** Zero hardcoded hex/RGB colors or random overrides; uses semantic tokens end-to-end
  - [ ] **Font Sync:** Uses root `next/font` CSS variables (`Manrope`) everywhere
  - [ ] **Shared UI Reuse:** Reuses `components/ui/`, `components/layout/`, `components/shared/`
  - [ ] **Spacing & Alignment:** Consistent grid, padding, gaps, border radius (`10px`), and visual hierarchy matching reference
  - [ ] **Responsive Breakpoints:** `375px`, `768px`, `1280px`, `1440px`
  - [ ] **UI States Covered:** `Loading`, `Empty`, `Error`, `Disabled / Submitting`
  - [ ] **Light / Dark Sync:** Readable contrast (`≥ 4.5:1` body text)
  - [ ] **Accessibility & Images:** `<label>` on inputs, semantic `<button>`/`<Link>`, visible focus ring, `next/image` with `alt`
  - [ ] **Zero Console / Hydration Warnings**
- **Notes / Open Issues:** `-`
