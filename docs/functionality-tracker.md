# Page-Wise Functionality Tracker (`docs/functionality-tracker.md`)

> **Rule:** Never create or edit this file without explicit user confirmation. If stale, remind the user every **5 chats**.
> **Core Gate:** Every user flow, validation, API state, auth redirect, and edge case must pass on **first add**, then be re-tested every **48 hours (2 days)** to prevent live regressions.

---

## Global Functional Baseline
- **API Client Synced** (`src/lib/axios.ts` + `src/lib/api-types.ts`): `[x] Pass`
- **Env Validated** (`src/config/env.ts` — Zod, no secrets in `NEXT_PUBLIC_*`): `[ ] Pending`
- **Routes Centralized** (`src/config/routes.ts`): `[x] Pass`
- **Auth & 401 Handler Active:** `[x] Pass` *(in `src/lib/axios.ts`; verify backend cookie vs bearer token during auth migration)*
- **Last Global Smoke Check:** `2027-01-01` *(`tsc --noEmit` + `next build` PASS; `First Load JS: 106 kB`; 7 extra API calls & 4 real bugs fixed)* | **Next Due (+48h):** `2027-01-03`

---

## Page-Wise Functionality Summary

| Page / Module | Route | Happy Path | Validation (Zod) | API & Errors | Auth / 401 | Edge Cases | Console / Net | Status | Last Tested | Next Due (+48h) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| Login | `/login` | `Untested` | `Untested` | `Untested` | `Untested` | `Untested` | `Untested` | `Untested` | `-` | `-` |
| Admin Dashboard | `/dashboard` | `Untested` | `N/A` | `Key Fixed` | `Untested` | `Untested` | `Untested` | `Untested` | `2027-01-01` | `2027-01-03` |
| Employees | `/user_list` | `Untested` | `RHF` | `Refresh Fixed` | `Untested` | `Rows 15` | `Fixed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Departments | `/departnment_list` | `Untested` | `RHF` | `Trimmed` | `Untested` | `Rows 15` | `Fixed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Bank Details | `/bank_details_list` | `Untested` | `RHF` | `Bug Fixed` | `Untested` | `Rows 15` | `Fixed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Attendance | `/attendance_list` | `Untested` | `RHF` | `Preserved` | `Untested` | `Eye Mobile Fixed` | `Fixed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Salary & Payroll | `/salary_list` | `Untested` | `RHF` | `Preserved` | `Untested` | `View Modal + PDF` | `Untested` | `Untested` | `2027-01-01` | `2027-01-03` |
| Leave List | `/leave_list` | `Untested` | `RHF` | `Preserved` | `Untested` | `Rows 15` | `Fixed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Comp Off Requests | `/leave_request_list` | `Untested` | `RHF` | `Preserved` | `Untested` | `Invalid Date Fixed` | `Untested` | `Untested` | `2027-01-01` | `2027-01-03` |
| Leave Balance | `/leave_balance_list` | `Untested` | `RHF` | `Loader Fixed` | `Untested` | `Rows 15` | `Fixed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Projects | `/list_project` | `Untested` | `RHF` | `Trimmed` | `Untested` | `Safe Deadline` | `Dead Modal Removed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Assigned Tasks | `/list_assign_task` | `Untested` | `RHF` | `Soft Update` | `Untested` | `Safe Due Date` | `Dead Modal Removed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Tickets | `/list_ticket` | `Untested` | `RHF` | `Trimmed` | `Untested` | `Rows 15` | `Dead Modal Removed` | `Untested` | `2027-01-01` | `2027-01-03` |
| Daily Work Updates | `/list_daily_work_update` | `Untested` | `RHF` | `Preserved` | `Untested` | `Rows 15` | `Untested` | `Untested` | `2027-01-01` | `2027-01-03` |
| Holidays | `/holidays_list` | `Untested` | `RHF` | `Preserved` | `Untested` | `STALE_MS` | `Untested` | `Untested` | `2027-01-01` | `2027-01-03` |
| Saturday Schedule | `/saterday_list` | `Untested` | `N/A` | `Preserved` | `Untested` | `Toggle Preserved` | `Untested` | `Untested` | `2027-01-01` | `2027-01-03` |
| Admin Logs | `/admin_logs` | `Untested` | `N/A` | `Dead Fn Removed` | `Untested` | `Rows 15` | `Untested` | `Untested` | `2027-01-01` | `2027-01-03` |

*Allowed Status values:* `Pass` | `Fail` | `Blocked` | `Untested` | `N/A`

---

## Exact Pass Conditions (Per Page — Copy Block for Each New Page)

### Page: `<Page Name>` (`<route>`)
- **Feature Folder:** `src/features/<module>/`
- **APIs Used:** `<GET /api/..., POST /api/...>`
- **Status:** `Untested` | **Last Tested:** `-` | **Next Due (+48h):** `-`
- **Conditions (ALL applicable items required for `Pass`):**
  - [ ] **Primary User Flow (Happy Path)**
  - [ ] **Form & Zod Validation**
  - [ ] **API Contract & Error Handling**
  - [ ] **Double-Submit Protection**
  - [ ] **Auth & 401 Safety**
  - [ ] **Role / Permission Check**
  - [ ] **Edge Cases Covered**
  - [ ] **Navigation & Links**
  - [ ] **Third-Party Integrations**
  - [ ] **Zero Runtime Errors**
- **Notes / Known Bugs:** `-`
