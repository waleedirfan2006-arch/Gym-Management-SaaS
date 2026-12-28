# Gym Management SaaS: Frontend Brief

Read this file before writing any code. Items marked **(proposed)** are not yet confirmed.

## 1. Overview
A web app for a real gym with two areas in one frontend: **Admin** and **Member**.

- **Frontend (Amaan):** React, TypeScript, Tailwind CSS, Vite
- **Backend (Waleed):** Python, FastAPI, PostgreSQL, authentication, APIs, Google Sheets integration, WhatsApp Business Cloud API
- **Hosting:** VPS + Docker. **Version control:** Git + GitHub
- One gym only, no multi-tenancy **(proposed)**

## MVP scope (approved, build this first)
| In the MVP | Later (full version) |
|---|---|
| Login and roles | Attendance |
| QR registration and admin approval | Dashboard charts |
| Members: list, search, add, edit | Automated WhatsApp reminders |
| Plans (view only) | Plan and settings editing |
| Payments: screenshot, approve, reject, cash | Notifications page |
| Expiry status and renewal | Full history pages |
| Simple member page: status and payment | |

Sections 5 to 7 describe the full version. Build only what this table lists.

## 2. Rules
1. The frontend talks only to the FastAPI REST API. Never connect to Google Sheets or the database.
2. No business logic in the UI. Fees, totals, expiry dates and statuses come from the API.
3. All API calls live in `src/services/`. Components never call `fetch` directly.
4. Use mock data first, switchable to the real API with `VITE_USE_MOCKS`.
5. Every data screen has loading, error and empty states.
6. Reusable components, responsive layout. Member and registration screens are mobile-first.
7. No secrets or real member data in the code or repo.
8. TypeScript strict mode. Avoid `any`.

## 3. Registration flow
1. Member scans the gym's QR code, which opens `/register`.
2. Member submits details and chooses a plan.
3. Request appears to the admin as **Pending**.
4. Admin takes or verifies payment, then approves (account created) or rejects.
5. MVP: admin clicks **Copy invite link** and sends it to the member manually. The backend generates the link and the member sets a password. Later: sent automatically on WhatsApp.

## 4. Plans (PKR)
The Rs. 1,500 membership fee is paid **once**.

| Plan | Monthly breakdown | Monthly total |
|---|---|---|
| Basic | Gym 2,000 | 2,000 |
| Basic With Cardio | Gym and cardio 3,000 | 3,000 |
| Personal Training | Training 3,000 + gym and cardio 3,000 | 6,000 |
| Basic With Personal Training | Gym 2,000 + training 3,000 | 5,000 |

These values are for mock data only. The live app reads them from the API.

## 5. Screens
### Public
- Login
- Register (from QR code)

### Admin (`/admin`)
- **Dashboard:** total, active and expired members, pending payments, new registrations, monthly revenue, growth and revenue charts
- **Pending registrations:** review, approve, reject
- **Members:** table, search, filter by plan and status, view, add, edit, delete (with confirmation)
- **Plans:** view and edit
- **Payments:** details and screenshot, approve, reject, mark cash received
- **Memberships:** start and expiry dates, renew, history
- **Attendance:** check-in date and time, history
- **Notifications:** expiring, expired, pending payments, WhatsApp reminder status
- **Settings:** gym information, plans, admin profile, notifications

Member table columns: ID, full name, phone, email, plan, joining date, expiry date, payment status, membership status.

### Member (`/member`) **(proposed)**
- My membership and renewal
- Pay by JazzCash (transaction ID + screenshot) or choose cash
- Payment, membership and attendance history
- Notifications and profile

## 6. Data types **(proposed)**
```ts
type Role = "admin" | "member";
type MembershipStatus = "active" | "expired";
type PaymentStatus = "pending" | "approved" | "rejected";
type PaymentMethod = "cash" | "jazzcash";

interface Member {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  planId: string;
  joiningDate: string;   // ISO date
  expiryDate: string;    // ISO date
  paymentStatus: PaymentStatus;
  membershipStatus: MembershipStatus;
}

interface Payment {
  id: string;
  memberId: string;
  memberName: string;
  amount: number;        // PKR
  method: PaymentMethod;
  transactionId?: string;
  screenshotUrl?: string;
  paidAt: string;        // ISO date-time
  status: PaymentStatus;
}
```

## 7. API draft **(proposed, agree with Waleed)**
```
POST   /auth/login                       GET  /auth/me
POST   /registrations                    GET  /registrations
POST   /registrations/{id}/approve       POST /registrations/{id}/reject
POST   /auth/set-password                (approve returns the invite link)
GET    /members                          POST /members
GET    /members/{id}                     PATCH /members/{id}     DELETE /members/{id}
GET    /plans                            PATCH /plans/{id}
GET    /payments                         POST /payments
POST   /payments/{id}/approve            POST /payments/{id}/reject
POST   /payments/{id}/cash-received
GET    /members/{id}/memberships         POST /members/{id}/renew
GET    /attendance                       POST /attendance
GET    /notifications                    GET  /dashboard/summary
GET    /settings                         PATCH /settings
GET    /me/membership                    GET  /me/payments       GET /me/attendance
```
The backend must enforce roles. Members can access only their own data.

## 8. Folder structure
```
src/
  app/          routes, providers, role guards
  components/   shared UI: Table, Modal, Button, StatCard, states
  features/     members/, payments/, plans/, attendance/ ...
  layouts/      AdminLayout, MemberLayout, PublicLayout
  services/     API client, one file per resource
  mocks/        mock data
  types/        shared types
```

## 9. Libraries **(proposed)**
React Router, TanStack Query, React Hook Form, Zod, Recharts

## 10. Build order
**MVP**
1. Setup, layouts, routing, shared components
2. Login, role guards, set-password page
3. QR registration, admin approval, invite link
4. Members: list, search, add, edit
5. Plans (view only), payments
6. Expiry status, renewal, simple member page

**Full version:** everything in the "Later" column.

One feature per branch. Run and review it before committing.

## 11. Open questions
- JWT or cookie sessions?
- How is attendance recorded: admin, member QR scan or a device?
- What is Google Sheets used for alongside PostgreSQL?
- Can JazzCash payments be verified automatically, or only by the admin?
- What details does the registration form need?
