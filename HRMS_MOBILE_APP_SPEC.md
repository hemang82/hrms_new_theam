# HRMS Mobile Application — Complete Developer Specification (UI + API + Conditions)

This document provides a complete, developer-friendly specification of all **HRMS modules**, including **UI screens/components**, **UI & business conditions**, **form fields**, and **API endpoints** extracted from `hrms_new_theam`. It is structured so a mobile developer (React Native / Flutter / Android / iOS) can replicate the exact same app behavior and UI flows.

---

## 1. Global App & API Configuration

### 1.1 Base URL & Environment
- **Active Base URL (Local & Live)**: `https://hrmsserver.ipotrending.com/api`
- **Alternate Base URL (commented in `.env`)**: `https://hrmsapi.tracewavetransparency.com/api`
- **Default Pagination**: `10` items per page (`PER_PAGE_DATA = 10`, `COUNT_PER_PAGE = 10`).
- **Search Debounce**: `500ms` (`SEARCH_DELAY = 500`).

### 1.2 Required HTTP Headers
Every API request (`src/utils/axios.services.js`) must include:
| Header | Value | Notes |
| :--- | :--- | :--- |
| `Authorization` | `<access_token>` | Stored after login (`ADMIN_access_token`) |
| `api-key` | `9nydHEO/d+r0XWa2B/EGvQ==` | App API key (`REACT_APP_API_KEY`) |
| `content-type` | `Application/json` | Default content type |

### 1.3 Standard Response Codes (`Codes`) & Global UI Handling
| Code | Constant | UI / Navigation Action |
| :--- | :--- | :--- |
| `1` | `SUCCESS` | Process `res.data`, show success toast on create/update/delete. |
| `0` | `ERROR` | Show error toast/alert with `res.message`. |
| `2` | `NOT_FOUND` | Show **No Data Found** empty-state UI (`NoDataFound`). |
| `400` | `VALIDATION_ERROR` | Show field/server validation error message. |
| `401` | `UNAUTHORIZED` | Clear local session & redirect to **Login** screen. |
| `403` | `ACCESS_TOKEN_EXPIRE` | Clear local session & redirect to **Login** screen. |
| `423` | `INACTIVE` | Show inactive account alert. |
| `500` | `INTERNAL_ERROR` | Show generic server error / retry prompt. |

### 1.4 Global UI Patterns
- **Loading State**: Full-screen spinner overlay (`Spinner`) when global `isLoading` is `true`.
- **Empty State**: Show `NoDataFound` component whenever list length is `0`.
- **Delete / Status Confirmation**: Always show a confirmation modal/dialog before calling any delete, approve, or reject API.
- **AWS S3 Upload Folders (`AwsFolder`)**: `profile_image`, `pan_card`, `aadhar_card`, `property_documents`, `payment_proof_documents`, `loan_complete_document`.

---

## 2. Module-Wise UI, Conditions & APIs

---

### Module 1: Authentication & Profile
- **Screens**: `Login`, `My Profile`, `Change Password`
- **APIs**:
  - `POST /admin_auth/login`
    - **Request**: `{ "email": "admin@gmail.com", "password": "******" }`
    - **Response**: `{ "code": 1, "message": "Login successful", "data": { "token": "<access_token>", "admin_id": 1, "email": "admin@gmail.com", "role": "1" } }`
  - `POST /auth/change_password`
    - **Request**: `{ "old_password": "******", "new_password": "******" }`
    - **Response**: `{ "code": 1, "message": "Password updated successfully", "data": {} }`
- **UI & Conditions**:
  - **Auth Guard**: On app launch, check `ADMIN_is_login` and `ADMIN_access_token`. If missing, show **Login**; otherwise navigate to **Dashboard**.
  - **Login UI**: Email/Username + Password inputs (with show/hide password toggle) + Submit button.
  - **Change Password UI**: Current Password, New Password, Confirm Password inputs with validation (passwords must match).

---

### Module 2: Dashboard
- **Screen**: `Dashboard`
- **APIs**:
  - `POST /admin_dashboard/dashboard_count`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": { "total_employee_count": 45, "present_count": 38, "absent_count": 7 } }`
  - `POST /common/birthday_anniversiry`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "name": "John Doe", "profile_image": "https://...", "type": "birthday", "date": "2026-12-15" } ] }`
- **UI & Conditions**:
  - **3 Summary Cards** (tappable, with animated count-up):
    1. **Total Employee** → taps navigate to **Employee List**.
    2. **Total Present** → taps navigate to **Attendance List**.
    3. **Total Absent** → taps navigate to **Attendance List**.
  - **Birthday & Anniversary Carousel**: Auto-playing horizontal slider (`autoplayTimeout: 1500ms`, dots enabled).
  - **Confetti Animation**: Rendered on screen when birthday/anniversary events are present.

---

### Module 3: Employee Management
- **Screens**: `Employee List`, `Add / Edit Employee`, `Employee Details`
- **APIs**:
  - `POST /admin_employee/emp_listing`
    - **Request**: `{ "search": "", "emp_leave_company": "0", "is_intern": "permanent" }` (filters optional)
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "employee_id": "TRACEWAVE001", "name": "Vivek Prajapati", "email": "...", "emp_leave_company": "0", "department_id": 1 } ] }`
  - `POST /admin_employee/add_employee`
    - **Request**: `{ "name": "...", "email": "...", "mobile": "...", "department_id": 1, "joining_date": "YYYY-MM-DD", "salary": 35000, "is_intern": "0" }`
    - **Response**: `{ "code": 1, "message": "Employee added", "data": { "id": 10 } }`
  - `POST /admin_employee/edit_employee`
    - **Request**: `{ "employee_id": 1, "name": "...", ... }`
    - **Response**: `{ "code": 1, "message": "Employee updated", "data": {} }`
  - `POST /admin_employee/emp_details`
    - **Request**: `{ "employee_id": 1 }`
    - **Response**: `{ "code": 1, "data": { "id": 1, "name": "...", "salary_history": [] } }`
  - `POST /admin_employee/delete_employee`
    - **Request**: `{ "employee_id": 1, "is_deleted": 0 }`
    - **Response**: `{ "code": 1, "message": "Employee deleted" }`
  - `POST /admin_employee/update_leave_join_date`
    - **Request**: `{ "employee_id": 1, "leave_date": "YYYY-MM-DD" }`
    - **Response**: `{ "code": 1, "message": "Updated successfully" }`
  - `POST /admin_employee/delete_emp_salary_history`
    - **Request**: `{ "salary_history_id": 5 }`
    - **Response**: `{ "code": 1, "message": "Deleted successfully" }`
  - `POST /admin_department/departments_listing` — Populate Department dropdown.
- **UI & Conditions**:
  - **List UI**: Search bar (`500ms` debounce), "+ Add Employee" button, paginated list/table with Edit, View Details, and Delete actions.
  - **Add vs Edit Mode**: Same form screen; if `emp_id` is passed, call `emp_details` to prefill fields and submit via `edit_employee` instead of `add_employee`.
  - **View Details UI**: Displays profile info, department, joining/leave dates, and salary history (with delete option per salary history item).

---

### Module 4: Department Management
- **Screen**: `Department List` (with Add/Edit Modal)
- **APIs**:
  - `POST /admin_department/departments_listing`
    - **Request**: `{ "page": 1, "per_page": 10, "search": "" }`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "name": "Engineering" } ], "total_count": 5 }`
  - `POST /admin_department/add_departments`
    - **Request**: `{ "name": "Engineering" }`
    - **Response**: `{ "code": 1, "message": "Department added" }`
  - `POST /admin_department/edit_departments`
    - **Request**: `{ "department_id": 1, "name": "Engineering" }`
    - **Response**: `{ "code": 1, "message": "Department updated" }`
  - `POST /admin_department/delete_departments`
    - **Request**: `{ "department_id": 1 }`
    - **Response**: `{ "code": 1, "message": "Department deleted" }`
- **UI & Conditions**:
  - Searchable list + "+ Add Department" button opening a modal/bottom-sheet.
  - Edit button opens the same modal prefilled with department name.
  - Delete button shows confirmation dialog before calling `delete_departments`.

---

### Module 5: Attendance Management
- **Screens**: `Attendance List`, `Add / Edit Attendance`
- **APIs**:
  - `POST /admin_emp_attendence/admin_emp_attedence_list`
    - **Request**: `{ "date": "YYYY-MM-DD", "emp_id": 1 }`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "emp_id": 1, "name": "...", "date": "2026-12-15", "check_in": "09:30", "check_out": "18:30", "status": "FD" } ] }`
  - `POST /admin_emp_attendence/admin_add_attendence`
    - **Request**: `{ "emp_id": 1, "date": "YYYY-MM-DD", "check_in": "09:30", "check_out": "18:30", "status": "FD" }`
    - **Response**: `{ "code": 1, "message": "Attendance added" }`
  - `POST /admin_emp_attendence/admin_edit_attendence`
    - **Request**: `{ "attendance_id": 1, "check_in": "09:30", "check_out": "18:30", "status": "FD" }`
    - **Response**: `{ "code": 1, "message": "Attendance updated" }`
  - `POST /admin_emp_attendence/approve_full_day`
    - **Request**: `{ "attendance_id": 1, "emp_id": 1 }`
    - **Response**: `{ "code": 1, "message": "Full day approved" }`
- **UI & Conditions**:
  - **List UI**: Date/Month filter, Employee filter, Search bar, "+ Add Attendance" button.
  - **Row Actions**: Edit attendance, and **Approve Full Day** action button (with confirmation) calling `approve_full_day`.
  - **Form UI**: Employee dropdown (`emp_listing`), Date picker, Check-in / Check-out time, Status.

---

### Module 6: Leave Management & Comp-Off Requests
- **Screens**: `Leave List`, `Add Leave`, `Comp-Off Request List`
- **APIs**:
  - `POST /admin_emp_leave/emp_leave_listing`
    - **Request**: `{ "emp_leave_company": "0" }`
    - **Response**: `{ "code": 1, "data": [ { "leave_id": 1, "emp_id": 1, "name": "...", "leave_type": "CL", "start_date": "2026-12-20", "end_date": "2026-12-21", "status": "0", "reason": "..." } ] }`
  - `POST /admin_emp_leave/add_leave` / `admin_add_leave` / `admin_emp_leave_add`
    - **Request**: `{ "emp_id": 1, "leave_type": "CL", "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD", "reason": "..." }`
    - **Response**: `{ "code": 1, "message": "Leave added" }`
  - `POST /admin_emp_leave/approve_reject_leave`
    - **Request**: `{ "leave_id": 1, "status": "1", "admin_reason": "" }` (`"1"` = Approve, `"2"` = Reject)
    - **Response**: `{ "code": 1, "message": "Leave status updated" }`
  - `POST /employee_leave/avilable_leave_balance_date`
    - **Request**: `{ "emp_id": 1, "date": "YYYY-MM-DD" }`
    - **Response**: `{ "code": 1, "data": { "available_cl": 3, "available_sl": 2 } }`
  - `POST /admin_emp_leave/compoff_request_listing`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "emp_id": 1, "name": "...", "date": "2026-12-10", "status": "0" } ] }`
  - `POST /admin_emp_leave/compoff_approve_reject`
    - **Request**: `{ "compoff_id": 1, "status": "1" }`
    - **Response**: `{ "code": 1, "message": "Comp-off updated" }`
- **UI & Conditions**:
  - **Leave List UI**: Filter by status/employee, Approve & Reject action buttons on pending leaves (with confirmation modal).
  - **Add Leave UI**: Select Employee, Date range, Leave Type; automatically calls `avilable_leave_balance_date` to display/validate available leave balance before submission.
  - **Comp-Off Screen**: Separate list showing comp-off requests with Approve / Reject buttons.

---

### Module 7: Leave Balance
- **Screen**: `Leave Balance List`
- **APIs**:
  - `POST /admin_emp_leave/all_emp_leave_balance`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": [ { "emp_id": 1, "name": "...", "cl": 4.5, "sl": 2, "co": 1 } ] }`
- **UI & Conditions**:
  - Read-only searchable/paginated list showing each employee's remaining leave balances.

---

### Module 8: Salary Management
- **Screen**: `Salary List`
- **APIs**:
  - `POST /admin_emp_attendence/salary_count`
    - **Request**: `{ "month": "11", "year": "2026", "emp_leave_company": "0", "is_intern": "permanent" }`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "employee_id": "TRACEWAVE001", "name": "Vivek Prajapati", "FD": 15, "HD": 1, "AB": 0, "OD": 2, "SUN": 5, "BD": 0, "CL": 2.5, "CO": 0, "LWP": 0, "salary": 35000, "day": 30, "gross_salary": 35000.00 } ] }`
  - `POST /admin_emp_attendence/download_salary_slip`
    - **Request**: `{ "emp_id": 1, "month": "11", "year": "2026" }`
    - **Response**: Binary PDF **Blob** (`responseType: 'blob'`).
  - `POST /admin_emp_attendence/update_monthly_tax`
    - **Request**: `{ "emp_id": 1, "month": "11", "year": "2026", "professional_tax": 200, "tds_amount": 0 }`
    - **Response**: `{ "code": 1, "message": "Tax & TDS updated successfully" }`
- **UI & Conditions**:
  - **List UI**: Month/Year filter, Search bar, Intern/Type filter, Status filter, **Export** dropdown (CSV / Excel), and **Manual Slip** button.
  - **Manual Slip**: Opens `https://hrmsserver.ipotrending.com/salary_slip_generator.html` in external browser/webview.
  - **Download Slip**: Calls `download_salary_slip` and saves/opens the returned PDF **Blob**.
  - **Edit Tax Modal** (`EDIT_SALARY_MODEL`): Opens modal to update monthly tax for an employee via `update_monthly_tax`, then refreshes list.

---

### Module 9: Bank Details
- **Screen**: `Bank Details List` (with Add Modal)
- **APIs**:
  - `POST /admin_auth/bank_details_listing`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "emp_id": 1, "bank_name": "HDFC", "account_number": "XXXX", "ifsc_code": "HDFC0001" } ] }`
  - `POST /admin_auth/add_bank_details`
    - **Request**: `{ "emp_id": 1, "bank_name": "HDFC", "account_number": "...", "ifsc_code": "..." }`
    - **Response**: `{ "code": 1, "message": "Bank details added" }`
  - `POST /admin_auth/delete_bank_details`
    - **Request**: `{ "bank_id": 1 }`
    - **Response**: `{ "code": 1, "message": "Bank details deleted" }`
- **UI & Conditions**:
  - List of employee bank accounts with "+ Add Bank Details" modal and Delete confirmation.

---

### Module 10: Holidays Management
- **Screen**: `Holidays List` (with Add/Edit Modal)
- **APIs**:
  - `POST /admin_holidays/holidays_listing`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "title": "Diwali", "date": "2026-11-08" } ] }`
  - `POST /admin_holidays/add_holidays`
    - **Request**: `{ "title": "Diwali", "date": "YYYY-MM-DD" }`
    - **Response**: `{ "code": 1, "message": "Holiday added" }`
  - `POST /admin_holidays/edit_holidays`
    - **Request**: `{ "holiday_id": 1, "title": "Diwali", "date": "YYYY-MM-DD" }`
    - **Response**: `{ "code": 1, "message": "Holiday updated" }`
  - `POST /admin_holidays/delete_holidays`
    - **Request**: `{ "holiday_id": 1, "is_deleted": 0 }`
    - **Response**: `{ "code": 1, "message": "Holiday deleted" }`
- **UI & Conditions**:
  - List showing holiday name, date, and Edit/Delete actions. Add/Edit uses a modal with Date picker + Title.

---

### Module 11: Saturday / Week-Off Management
- **Screen**: `Saturday / Week-Off List`
- **APIs**:
  - `POST /common/week_off_listing`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "saturday_no": 1, "is_off": 1 } ] }`
  - `POST /common/edit_week_off`
    - **Request**: `{ "id": 1, "is_off": 1 }`
    - **Response**: `{ "code": 1, "message": "Week-off updated" }`
- **UI & Conditions**:
  - Displays configured week-off Saturdays with an Edit toggle/modal to update working vs off Saturdays.

---

### Module 12: Daily Work Update
- **Screen**: `Daily Work Update List` (with Add/Edit Modal)
- **APIs**:
  - `POST /admin_daily_task/daily_work_update_listing`
    - **Request**: `{ "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD" }`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "emp_id": 1, "name": "...", "date": "2026-12-15", "description": "..." } ] }`
  - `POST /admin_daily_task/add_daily_work`
    - **Request**: `{ "emp_id": 1, "date": "YYYY-MM-DD", "description": "..." }`
    - **Response**: `{ "code": 1, "message": "Work update added" }`
  - `POST /admin_daily_task/edit_daily_work`
    - **Request**: `{ "work_id": 1, "description": "..." }`
    - **Response**: `{ "code": 1, "message": "Work update edited" }`
  - `POST /admin_daily_task/delete_daily_work`
    - **Request**: `{ "work_id": 1 }`
    - **Response**: `{ "code": 1, "message": "Work update deleted" }`
- **UI & Conditions**:
  - Filterable/searchable list of daily work logs with Add, Edit, and Delete (with confirmation).

---

### Module 13: Birthday & Anniversary
- **Screen**: `Birthday & Anniversary List`
- **APIs**:
  - `POST /common/birthday_anniversiry`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "name": "...", "profile_image": "...", "type": "birthday", "date": "2026-12-15" } ] }`
- **UI & Conditions**:
  - Displays employee name, photo, event type (Birthday / Work Anniversary), and date.

---

### Module 14: Project, Assign Task & Ticket Management
- **Screens**:
  - **Projects**: `Project List`, `Add / Edit Project`
  - **Assign Tasks**: `Assign Task List`, `Add / Edit Assign Task`
  - **Tickets**: `Ticket List`, `Add / Edit Ticket`
- **APIs**:
  - **Projects** (`/admin_daily_task/`):
    - `POST /admin_daily_task/project_listing` — Req: `{}` | Res: `{ "code": 1, "data": [ { "id": 1, "project_name": "..." } ] }`
    - `POST /admin_daily_task/create_project` — Req: `{ "project_name": "...", "description": "..." }` | Res: `{ "code": 1, "message": "Project created" }`
    - `POST /admin_daily_task/update_project` — Req: `{ "project_id": 1, "project_name": "..." }` | Res: `{ "code": 1, "message": "Project updated" }`
    - `POST /admin_daily_task/delete_project` — Req: `{ "project_id": 1 }` | Res: `{ "code": 1, "message": "Project deleted" }`
  - **Tasks** (`/admin_daily_task/`):
    - `POST /admin_daily_task/assign_task_listing` — Req: `{}` | Res: `{ "code": 1, "data": [ { "task_id": 1, "project_id": 1, "emp_id": 1, "title": "...", "status": "pending" } ] }`
    - `POST /admin_daily_task/assign_task` — Req: `{ "project_id": 1, "emp_id": 1, "title": "...", "description": "..." }` | Res: `{ "code": 1, "message": "Task assigned" }`
    - `POST /admin_daily_task/update_assign_task` — Req: `{ "task_id": 1, "title": "..." }` | Res: `{ "code": 1, "message": "Task updated" }`
    - `POST /admin_daily_task/update_task_status` — Req: `{ "task_id": 1, "status": "completed" }` | Res: `{ "code": 1, "message": "Status updated" }`
    - `POST /admin_daily_task/delete_assign_task` — Req: `{ "task_id": 1 }` | Res: `{ "code": 1, "message": "Task deleted" }`
  - **Tickets** (`/admin_daily_task/`):
    - `POST /admin_daily_task/ticket_listing` — Req: `{}` | Res: `{ "code": 1, "data": [ { "id": 1, "title": "...", "status": "open" } ] }`
    - `POST /admin_daily_task/create_ticket` — Req: `{ "title": "...", "description": "..." }` | Res: `{ "code": 1, "message": "Ticket created" }`
    - `POST /admin_daily_task/update_ticket` — Req: `{ "ticket_id": 1, "title": "..." }` | Res: `{ "code": 1, "message": "Ticket updated" }`
    - `POST /admin_daily_task/delete_ticket` — Req: `{ "ticket_id": 1 }` | Res: `{ "code": 1, "message": "Ticket deleted" }`
- **UI & Conditions**:
  - **Projects**: List with "+ Add Project", Edit, Delete.
  - **Assign Tasks**: List with status dropdown/action (`update_task_status`), Edit, Delete.
  - **Tickets**: List with "+ Add Ticket", Edit, Delete.

---

### Module 15: Admin Logs
- **Screen**: `Admin Logs`
- **APIs**:
  - `POST /common/get_api_logs`
    - **Request**: `{}`
    - **Response**: `{ "code": 1, "data": [ { "id": 1, "action": "...", "created_at": "..." } ] }`
- **UI & Conditions**:
  - Read-only paginated/searchable log viewer.

---

## 3. Pending / Missing / Cleanup Notes for Backend & Mobile

1. **Unused Legacy Loan/Fintech APIs**: `src/utils/api.services.js` contains legacy loan, credit, Razorpay, and EMI endpoints (`/admin/loan/*`, `/admin/credit/*`, `/razorpay/*`, `/admin/charge/*`). **Ignore these for the HRMS mobile app.**
2. **Missing `editProfile` API**: `src/pages_astro/MyProfile/index.js` imports `editProfile`, which is not defined in `src/utils/api.services.js`. Confirm with backend if profile editing is needed.
3. **Commented-Out FAQ APIs**: `src/pages_astro/ManageFaq/index.js` has `FAQList`, `AddFAQ`, `editFaqs`, and `DeleteFAQ` commented out.
4. **Commented-Out Headers**: `accept-language`, `role`, and `is_encript` in `src/utils/axios.services.js` are commented out—confirm with backend if mobile needs them.
5. **Production Flag**: `PRODUCTION = false` in `src/config/constant.js` (currently both local and live `.env` URLs point to `https://hrmsserver.ipotrending.com/api`).
