# HRMS — Complete Module Updates & Figma Redesign Flow

> Last Updated: 2026-12-29  
> Repository: `hemang82/hrms_new_theam` (`main`)

---

## 1. Summary of Code Updates (React HRMS Admin Panel)

### 1.1 Employee Add & Edit (`/admin_employee/add_employee`, `/admin_employee/edit_employee`)
- **File:** `src/pages_astro/ManageCustomer/AddCustomer.js`
- Added 2 optional numeric fields with validation (`min: 0`):
  - `tax` (label: **Tax** — blank defaults to `0`)
  - `tds` (label: **TDS** — blank defaults to `0`)
- Edit form pre-fills `professional_tax` → `tax` and `tds` → `tds` from `emp_details` API response.

### 1.2 Employee List (`/user_list`)
- **File:** `src/pages_astro/ManageCustomer/index.js`
- Added strict frontend status filtering (`emp_leave_company`) inside `filteredCustomerList` to prevent mixed Active/Inactive records.
- Optimized PrimeReact DataTable `globalFilterFields`.

### 1.3 View Employee Profile
- **File:** `src/pages_astro/ManageCustomer/ViewCustomer.js`
- Added **Salary Increment History** table card displaying Old Salary, Increment amount (green positive / red negative), and New Salary.

### 1.4 Salary & Payroll Module (`/salary_list`)
- **Files:** `src/pages_astro/ManageSalary/index.js`, `src/utils/api.services.js`
- **API added:** `updateMonthlyTax(request)` → `POST /admin_emp_attendence/update_monthly_tax`
- **Table columns updated:** `Gross Salary` (`gross_salary`), `Tax` (`tax`), `TDS` (`tds`), `Payable Salary` (`payable_salary ?? totalSalary`).
- **Filters fixed:**
  - Default employee type changed from `Permanent` → **`All Types`** (`INTERN_FILTER_OPTIONS[0]`).
  - When **`All Types`** is selected, `is_intern` key is **omitted** from API payload (only `month`, `year`, `emp_leave_company` are sent).
  - Changing Date or Type filter preserves the current `employeeStatus?.key` (`Active` / `Inactive`).
- **Download Salary Slip Modal:**
  - Compact month DatePicker (`MMM-YYYY`, width `280px`).
  - Calculation mode (`Auto` / `Manual Paid Days`).
  - Multi-Month Slip dropdown (`Current Month Only` / `Last 3 Months` / `Last 6 Months`).
  - **Independent Checkboxes (Both can be selected):**
    - `Apply Tax` + Amount Input
    - `Apply TDS` + Amount Input
    - Styled with theme color `#1F7494`.
    - Switching/unticking preserves default/entered input values (does not wipe them).
  - **`update_monthly_tax` payload rules:**
    - Checkbox **untick** → sends `0` (removes for that month).
    - Checkbox **tick** + amount entered → sends custom number.
    - Checkbox **tick** + input **blank** → sends `null` (reverts to employee default).
    - `required` attribute removed from Tax/TDS inputs to allow sending `null`.
  - Employee Summary Card positioned just above action buttons.
  - **Separate Action Buttons & Loading States:**
    - **`Update Tax`** (`taxUpdateLoading`: `'Updating...'`) → calls `update_monthly_tax` only, shows backend toast message, refreshes salary table, and closes modal (does NOT download PDF).
    - **`Download Slip`** (`downloadLoading`: `'Downloading...'`) → calls `update_monthly_tax` first, then `download_salary_slip` on success to open PDF preview.

### 1.5 Attendance Module (`/attendance_list`)
- **File:** `src/pages_astro/ManageAttendance/index.js`
- Settlement column renamed to **`Sett-Time`** with `whiteSpace: 'nowrap'`.
- Settlement button disabled on running day, when work hours ≥ 8h 20m, or when no work hours are recorded.
- Fixed employee filter `localStorage` persistence (`localStorage.removeItem(EMP_ID)` when resetting / selecting All Employees).
- Default employee type changed from `Permanent` → **`All Types`** (`INTERN_FILTER_OPTIONS[0]`), including inside `restFunction`.
- `onChangeApiCalling` omits `is_intern` when `All Types` is selected.
- `onChangeApiCalling` preserves `employeeStatus?.key` (`Active` / `Inactive`) when changing other filters.

### 1.6 Holidays Module (`/holidays_list`)
- **File:** `src/pages_astro/Holidays/index.js`
- Removed `festival?.is_upcoming &&` condition so **Edit & Delete buttons appear on ALL holiday cards** (both upcoming and past).
- Added `fetchData()` after both Add and Edit success so changes reflect immediately in the list.
- Updated year DatePicker `disabledDate` to allow **current year + next year only**:
  ```js
  disabledDate={(current) => current && current.year() > dayjs().year() + 1}
  ```
  (Currently allows `2026` & `2027`; `2028+` remain disabled until `2027`.)

### 1.7 Admin Logs (`/admin_logs`)
- **File:** `src/pages_astro/ManageAdminLogs/index.js`
- Read-only PrimeReact DataTable showing Id, User Name, Module Name, Action, Created At.
- Added **UI-only filter** inside `fetchData` to hide today's date logs:
  ```js
  const filteredLogs = (response?.data || []).filter(
      (item) => !item?.created_at || !dayjs(item.created_at).isSame(dayjs(), 'day')
  );
  ```

### 1.8 Sidebar Navigation
- **File:** `src/layout/Slidebar/index.js`
- Added **`Letterhead`** link inside **`Others`** menu opening in a new tab:
  `https://hrmsserver.ipotrending.com/letterhead_generator.html`

---

## 2. Figma Redesign Flow (3 Phases — No Code Changes)

- **Figma File (Latest Duplicate):** `https://www.figma.com/design/CFwqcss98uarZO6iKPZkcZ`
- **Original File:** `https://www.figma.com/design/cNhUFWeUap7GatgwfCpDak`

### Design System Tokens
- **Brand Color:** `#1F7494` (Primary), `#134E65` (Dark), `#EAF4F8` (Soft Light)
- **Surfaces & Borders:** `#F6F8FA` (Canvas), `#FFFFFF` (Surface), `#E2E8F0` (Border)
- **Typography:** **`Manrope`** (`Medium 500` body/table/inputs, `SemiBold 600` labels/buttons/badges/active nav, `Bold 700` headings/KPIs)
- **Icons:** Crisp **Tabler/Lucide-style Vector SVG Icons** (replaced all emoji icons)
- **Synced Component Dimensions:**
  - Inputs / Search fields: `44px` height, `10px` radius
  - Form / Modal buttons: `44px` (or `40px` toolbar/header), `10px` radius
  - Sidebar: `256px` wide, `36px` nav items, consistent bottom Admin User Card
  - Header: `1184px × 72px` (`Global Search` `210px`)
  - Table content area: `1128px` exact fit (1:1 header-to-column `FIXED` widths)

### Phase Breakdown

#### Phase 1 — Auth, Dashboard & Employees (Page 1)
- `00. Design System — Tokens & Typography`
- `01. Login — Desktop (1440×900)` & `01m. Login — Mobile (390×844)`
- `02. Forgot Password — Desktop (1440×900)`
- `03. Logout Confirmation Modal`
- `04. Admin Dashboard — Desktop (1440×1024)` & `04m. Dashboard — Mobile (390×844)`
- `05. My Profile — Desktop (1440×960)`
- `06. Employee List — Desktop (/user_list)` & `06m. Employee List — Mobile (390×844)`
- `07. Add / Edit Employee — Desktop` (includes Tax & TDS card)
- `08. View Employee Profile — Desktop` (Hero stats + Salary Increment History)
- `09. Department List` + `09m. Add / Edit Department Modal`
- `10. Bank Details List` + `10m. Add / Edit Bank Details Modal`
- **Prototype Links:** 57 interactive click connections (Desktop + Mobile flow starting points)

#### Phase 2 — Attendance, Salary & Leave (Page 2)
- `11. Attendance List — Desktop (/attendance_list)` & `11m. Attendance List — Mobile (390×844)`
- `12m. Add / Edit Attendance Modal` (`520px` — converted from full page to modal)
- `13. Salary List — Desktop (/salary_list)` (Summary KPI strip + Gross/Tax/TDS/Payable columns)
- `13m. Download Salary Slip Modal (500px)` (Both Tax & TDS checkboxes, Summary card above buttons, `Cancel | Update Tax | Download Slip`)
- `13p. Manual Salary Slip Modal (460px)`
- `14. Leave Request List (/leave_request_list)`
- `15m. Add / Edit Leave Modal` (`520px` — converted from full page to modal)
- `16. Leave Balance List (/leave_balance_list)`
- **Alignment Fixed:** All 4 Phase 2 tables aligned 1:1 with `FIXED` column widths matching headers.
- **Prototype Links:** 32 interactive click connections.

#### Phase 3 — Projects, Work, Calendar & Logs (Page 3)
- `17. Project List (/list_project)`
- `18. Assign Task List (/list_assign_task)`
- `19. Ticket List (/list_ticket)`
- `20. Daily Work Update (/list_daily_work_update)`
- `21. Holidays List (/holidays_list)` (`2026 & 2027` filter, Edit/Delete on all cards) + `21m. Add / Edit Holiday Modal`
- `22. Saturday List (/saterday_list)` (Working / Off toggle switches)
- `23. Admin Logs (/admin_logs)` (Read-only audit trail)

### Optional Manual Typography Polish in Figma
Due to Starter plan MCP monthly call limits, run these 3 quick steps per page inside Figma if desired:
1. `Ctrl + A` → **Selection colors**: change `#94A3B8` → `#475569` and `#475569` → `#334155`.
2. Ensure any remaining `Regular` text weights are set to `Medium (500)`.
3. `Ctrl + click` any table header text (e.g., `EMPLOYEE`) → **`Edit → Select all with → Same text properties`** → set Size `11` and Letter spacing `5%`.
