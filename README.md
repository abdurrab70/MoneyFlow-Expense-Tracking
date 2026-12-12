# MoneyFlow

A MERN personal-finance tracker starter with BDT currency, dark-only theme, email/password authentication, Google Identity Services sign-in, income/expense tracking, cost checklist, and daily/monthly/yearly summaries with a dark-only midnight and slate interface.

## Requirements
- Node.js 20+
- pnpm 9+
- MongoDB local or Atlas
- Google OAuth Web Client ID (optional; email/password works without it)

## Run locally

### 1. Configure the single root environment file
```bash
cp .env.example .env
```
Set the backend variables in the upper section of the root `.env`, and the Vite variables in the frontend section at the bottom. Do not create separate frontend/backend `.env` files. The distributable ZIP intentionally excludes `.env` secrets; keep your private local `.env` backup or create it from `.env.example`.

### 2. Backend
```bash
cd backend
pnpm install
pnpm dev
```

### 3. Frontend (new terminal)
```bash
cd frontend
pnpm install
pnpm dev
```

Open http://localhost:5173.

## Important behavior
- All amounts are integer BDT values in the UI (MongoDB stores numeric amounts).
- Balance is calculated from the user's transactions: income minus expenses.
- Saving a cost checklist item creates a pending item only. Checking the saved item records one linked expense; unchecking removes only that linked expense. The operation is protected against duplicate completion.
- Reports use the user's local date boundaries sent by the browser.
- This is an MVP foundation, not a financial institution or accounting/tax product. Review security, backups, OAuth consent configuration, and deployment settings before production use.

## Deploy
- Deploy `backend` as a Node service and configure its environment variables.
- Deploy `frontend` as a static Vite site (`pnpm build`, output `dist`).
- Add the deployed frontend origin to `CLIENT_URL` and set `VITE_API_URL` to the deployed backend API URL.


## Phase 1: Backend setup

1. Open a terminal in `backend/` and run `pnpm install`.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI`, a randomly generated `JWT_SECRET` (at least 64 characters), and `CLIENT_URL`. For multiple frontend origins, separate them with commas.
4. Optionally set `GOOGLE_CLIENT_ID` to enable Google Identity Services login.
5. Run `pnpm dev`. The API health endpoint is `http://localhost:5000/api/health`.

### Authentication endpoints

- `POST /api/auth/signup` — `{ name, email, password }`
- `POST /api/auth/login` — `{ email, password }`
- `POST /api/auth/google` — `{ credential }` (Google ID token)
- `GET /api/auth/me` — current authenticated user
- `POST /api/auth/logout` — clear authentication cookie
- `PATCH /api/auth/profile` — allowlisted `{ name?, avatar?, theme? }`
- `PATCH /api/auth/change-password` — `{ currentPassword, newPassword }`

The browser must send requests with credentials enabled. The API uses an HttpOnly cookie and checks the `Origin` header on state-changing requests. Keep `CLIENT_URL` exact (scheme + hostname + optional port). Production frontend and backend should preferably use custom domains under the same site; cross-site cookies may be restricted by some browser privacy settings.

Email/password signup does not yet implement email verification or password-reset email delivery because no transactional email provider has been configured. Google sign-in only accepts Google ID tokens with a verified email. For multi-instance production deployments, replace the default in-memory rate-limit store with a shared Redis-backed store.

## Phase 2 — Financial API

### MongoDB requirement

Checklist completion changes two documents (a `Note` and its linked `Transaction`) atomically. Use MongoDB Atlas or a local MongoDB replica set. A standalone MongoDB server does not support multi-document transactions.

### Transaction endpoints (authenticated)

- `GET /api/transactions?type=income&from=2026-12-01&to=2026-12-31&page=1&limit=50`
- `POST /api/transactions` — `{ "type": "expense", "amount": 250.50, "category": "Food", "description": "Lunch", "date": "2026-12-09", "paymentMethod": "Cash" }`
- `PATCH /api/transactions/:id` — accepts only transaction fields; checklist-generated expenses cannot be edited directly.
- `DELETE /api/transactions/:id` — only deletes a user's manually-created transaction.

Amounts must be JSON numbers (not numeric strings), greater than zero, and have no more than two decimal places. All money is BDT.

### Checklist endpoints (authenticated)

- `GET /api/notes`
- `POST /api/notes` — `{ "title": "Electricity bill", "description": "December", "cost": 850 }`
- `PATCH /api/notes/:id` — update title, description or cost. If completed, its generated expense is updated in the same database transaction.
- `PATCH /api/notes/:id/toggle` — send the desired state, not a blind toggle: `{ "isCompleted": true }` or `{ "isCompleted": false }`.
- `DELETE /api/notes/:id` — deletes the checklist item and unlinks its recorded expense; the expense remains in the ledger.
- `DELETE /api/notes` — clears all checklist items and unlinks completed expenses; no transaction records are deleted.

The explicit `isCompleted` desired-state request is idempotent: retrying `{ "isCompleted": true }` will not create another expense. The frontend checklist now sends this payload.

### Reports (authenticated)

- `GET /api/reports/summary?timeZone=Asia%2FDhaka`
- `GET /api/reports/daily?date=2026-12-09&timeZone=Asia%2FDhaka`
- `GET /api/reports/monthly?year=2026&month=12&timeZone=Asia%2FDhaka`
- `GET /api/reports/yearly?year=2026&timeZone=Asia%2FDhaka`

Reports default to `Asia/Dhaka`. You may provide another valid IANA timezone. Aggregations run in MongoDB and are always scoped to the authenticated user.

### Important behavior

- Available balance is derived from transaction totals: total income minus total expense. It is not maintained as a second mutable balance field, avoiding stale-balance race conditions.
- Checklist-generated transactions are protected by a unique partial index on `sourceNote` as a second line of defense against duplicate expenses.
- Note/linked-expense create, update, completion and revert operations use MongoDB transactions. Deleting or clearing checklist items preserves recorded expenses by clearing their `sourceNote` link.
- The API ignores no ownership boundaries: user IDs are taken only from the authenticated session, never from request bodies.

---

## Phase 3 — Editing, Account Recovery & UI Refresh

### New capabilities

- Edit income and expense transactions from the dashboard. Checklist-generated expenses remain protected from direct transaction editing.
- Edit checklist title, description and cost. If a checklist item is already completed, its linked expense is updated in the same MongoDB transaction. A zero cost removes only the verified linked expense; a later positive cost can create the link again.
- Forgot-password and reset-password endpoints using a generic SMTP transport (Gmail App Password supported).
- Reset tokens are generated with a cryptographically secure random source, stored only as SHA-256 hashes, expire after 15 minutes, and are consumed atomically once.
- Password reset increments `tokenVersion`, revoking existing JWT sessions.
- Unknown emails and accounts without a local password receive the same public forgot-password response.
- Responsive editorial authentication pages, reusable transaction/note forms, confirmation dialogs, a top-right account menu and a persistent dark-only design system.

### SMTP setup (Gmail App Password)

Copy `backend/.env.example` to `backend/.env` and configure:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-address@gmail.com
SMTP_PASS=your-16-character-google-app-password
EMAIL_FROM=your-address@gmail.com
```

Use a Google App Password, not your normal Gmail password. Two-Step Verification must be enabled on the Google account before creating an App Password. Keep `.env` private and never commit it.

### Password recovery API

- `POST /api/auth/forgot-password` with `{ "email": "you@example.com" }`
- `POST /api/auth/reset-password` with `{ "token": "64-character-hex-token", "password": "new-password" }`

When SMTP is healthy, the public forgot-password response is generic for known and unknown emails. A configured account whose email delivery fails receives a 503 so the UI does not claim the message was sent. Reset tokens expire in 15 minutes and cannot be reused. After reset, all previously issued JWTs are invalidated; the user must sign in again. Logout also increments the account token version, so it revokes all active sessions for that account (not only the current browser).

### Important runtime requirement

Checklist completion/edit/delete uses MongoDB multi-document transactions. Run MongoDB Atlas or a local MongoDB replica set. A standalone MongoDB server does not support these transactions.

### Run

```bash
# Terminal 1
cd backend
pnpm install
pnpm dev

# Terminal 2
cd frontend
pnpm install
pnpm dev
```

## Phase 3.1 updates

- Cost Checklist now has automatic title/amount rows. A row is saved once both values are present; the next blank row appears automatically. Completed checklist expenses can be edited through their linked checklist item from either the checklist or Expense list. Deleting one checklist item or clearing the checklist preserves its recorded expense as a normal ledger transaction; unticking a still-existing item continues to remove its linked expense.
- The dashboard uses a top-right account menu for guide, developer information and logout. The app now uses a consistent dark-only theme.
- Admin access is enforced by the backend on every `/api/admin/*` endpoint using the authenticated database role. The admin role is never assigned merely because someone signs up with the configured email. Bootstrap requires the exact `ADMIN_EMAIL` account to be signed in and a separate private `ADMIN_BOOTSTRAP_SECRET`.
- `/admin` shows platform totals and recent users. A non-admin API request receives HTTP 403; the frontend sends that user back to `/`.

### Password reset SMTP setup (Gmail)

Set these backend environment variables in the backend hosting service (Render, Railway, etc.) and redeploy/restart the backend:

```env
CLIENT_URL=https://your-frontend-domain.example
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-gmail-address@gmail.com
SMTP_PASS=your-16-character-google-app-password
EMAIL_FROM=your-gmail-address@gmail.com
```

Use a Google **App Password**, not your normal Gmail password. Enable 2-Step Verification on the Google account first, generate an App Password, and paste the 16 characters without spaces. For port 465 use `SMTP_SECURE=true`; for Gmail port 587 use `SMTP_SECURE=false` (STARTTLS). `CLIENT_URL` must be the deployed frontend origin, without `/api` or a reset path.

When a known password-based account requests a reset, the backend verifies the SMTP connection before sending. On configuration or delivery failure it logs SMTP diagnostic fields on the server and responds with HTTP 503 (`EMAIL_NOT_CONFIGURED` or `EMAIL_DELIVERY_FAILED`) rather than showing a false success. Unknown emails still receive the generic anti-enumeration response. Check the backend deployment logs for `[email]` messages, verify all environment variable names exactly, check Gmail's App Password and account security settings, and inspect Spam/Promotions. SMTP `sendMail` acceptance means the provider accepted the message; it does not guarantee inbox placement.

### Admin account setup

1. Add `ADMIN_EMAIL=the-admin-email@example.com` to the backend environment.
2. Register or sign in using that exact email.
3. While signed in, run this once from a trusted terminal (replace the URL and secret):

```js
await fetch('https://your-api-domain.example/api/admin/bootstrap', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ secret: 'YOUR_ADMIN_BOOTSTRAP_SECRET' }),
}).then((response) => response.json());
```

Run this in the browser console while signed in to the configured admin account (the backend CORS allowlist must include your frontend origin). After a successful bootstrap, remove `ADMIN_BOOTSTRAP_SECRET` from the backend environment and redeploy. Do not paste the secret into frontend source or commit it.
4. Open the top-right user menu and choose **Admin dashboard**.
5. Do not expose `ADMIN_EMAIL` or `ADMIN_BOOTSTRAP_SECRET` as frontend (`VITE_`) variables. Admin role is stored on the user record and checked server-side.

Existing MongoDB replica-set requirement for checklist/transaction multi-document transactions still applies. The new admin `role` field defaults to `user` for existing and new users; only the authenticated bootstrap flow can grant the admin role.


## Phase 3.2 UI and checklist ledger behavior

- Editorial panels are vertically balanced and use the same financial snapshot card on Login, Signup and Forgot Password. Autofilled email fields retain the selected theme, and email values are trimmed/lowercased and validated before submission.
- Dashboard summary cards are more compact. BDT amounts display the Lucide `BangladeshiTaka` icon (frontend uses `lucide-react` 0.577+).
- Checklist item deletion and `DELETE /api/notes` preserve existing expense transactions. The backend unsets `sourceNote` so those expenses become editable/deletable like ordinary transactions. Unticking a checklist item that still exists continues to remove its associated expense; re-ticking uses the idempotent desired-state operation and unique index to prevent duplicates.
- React Router v7 future flags are enabled to silence the corresponding migration warnings in React Router v6.

## Phase 3.3 updates

- Public dashboard shell is available to guests; financial records, checklist items, and reports remain private behind authenticated API routes.
- Guests are prompted to sign in before creating or editing personal finance data.
- Added the top navigation, role-gated Admin link, account menu, User Guide and Developer Info dialogs.
- Added icon-only social links in the footer (GitHub, WhatsApp, Discord, LinkedIn and Gmail compose).
- Recent Transactions and Cost Checklist use an even two-column desktop layout and stack on smaller screens.
- Income and expense categories include suggestions while still accepting custom category text.
- Checklist quick-add now creates the next row on the first amount digit while keeping the current row editable until blur/Enter saves it.
- Removed browser number-input spinner controls.


## Environment setup (single root file)

Keep configuration in one root `.env` file. Copy `.env.example` to `.env` in the project root, then fill in the values. The file is divided into **BACKEND** settings first and **FRONTEND (Vite)** settings at the bottom. The backend loads this root file directly; Vite is configured with `envDir: '..'` to read the same file. Never commit `.env`.

- Start the backend from `backend/` with `pnpm dev` (or your usual backend start command).
- Start the frontend from `frontend/` with `pnpm dev`.
- For deployment, set the corresponding variables in each hosting provider's environment settings; a local root `.env` does not automatically configure separate hosted services.

## Phase 3.6 UI and checklist refinements

- Updated the application to the requested slate palette: canvas `#22262E`, header/footer `#1F232B`, cards `#292E38`, elevated surfaces `#323845`, primary text `#D8DEE9`, secondary text `#A0A9B8`, and accent `#B9C9CD`.
- Replaced the app mark and favicon with the supplied wallet SVG, recoloured white. Social icons use one consistent monochrome tone.
- Removed rounded corners throughout the interface.
- Reworked the cost checklist so saved and new entries stay in the same editable input rows. Selecting the check on a new row saves the item and records its expense in one action; existing rows can be edited directly.
- Checklist-generated expenses now use the item title as their transaction category and description rather than displaying a generic `Checklist:` title.


## Phase 3.7 updates

- Google-only accounts receive provider-specific recovery guidance from the forgot-password flow; password-enabled accounts continue to receive secure reset emails.
- Reset-password page includes a direct Login action.
- New checklist rows persist to MongoDB after both title and amount are entered and the row is left; pending rows can be deleted, and checking a saved row records its expense.
- Added monthly and yearly financial summaries, month-by-month annual breakdown, A4 preview, PDF print/export and PNG image export.
- New transaction forms default to the current local date without requiring a date field; existing transactions retain editable dates.
- Recent transaction rows show clean labels without checklist prefixes or redundant date metadata.
- Discord brand SVG is used for the footer icon.

## Phase 3.9 — final UX and deployment handoff

### Dashboard and money display
- Currency is rendered once as `BDT` followed by a locale-formatted amount. Shared money formatting uses a number formatter rather than a locale currency string, preventing duplicated `BDT` prefixes.
- Recent Transactions uses a primary Add new action. Transaction descriptions remain separate from their category/title, and checklist-linked expenses display the original checklist title.
- Monthly Snapshot includes a clearer spending-ratio message and progress bar. A floating circular scroll indicator shows the page percentage and returns the user to the top when selected.
- The footer keeps its social icons within the responsive footer layout. Discord uses its original brand artwork so its controller mark remains visible.

### Cost checklist workflow
1. Enter a title and amount in the fixed first row.
2. Press Enter in the amount field or select the first-row check action to save a pending checklist item. This action only adds the checklist item; it does not create an expense.
3. Select the check action on the saved checklist row when the cost is actually paid. This creates the linked expense.
4. Uncheck a completed saved row to remove its linked expense and return the item to pending. Edit and delete remain available.

Checklist creation and expense recording are intentionally separate actions to avoid recording an expense before payment.

### Reports and controls
- Monthly and yearly summaries remain available in responsive layouts, including A4 preview and PDF/image export.
- Calculation is displayed as `income − expenses = net amount BDT`.
- Category control includes a leading clear/show control. Income and Expense selectors use restrained, distinct slate-tinted states.
- The User Guide in the account menu describes the updated checklist workflow and report exports.

### Production deployment checklist
Before deploying, verify the production `.env` values, exact frontend origin in `CLIENT_URL`, frontend `VITE_API_URL`, Google OAuth authorized origins/redirect configuration, SMTP credentials if password recovery is enabled, and MongoDB Atlas replica-set availability for multi-document transactions. Run the backend and frontend build checks locally, test signup/login/Google login/password recovery, verify user data isolation, test checklist add/pay/unpay/edit/delete, and export monthly and yearly reports. Configure HTTPS, backups, monitoring, and rate-limit storage for a multi-instance production deployment.

> This update improves the application source and user experience, but production readiness still requires environment-specific integration tests and deployment verification. Do not deploy without running those checks against the actual production configuration.


## Phase 3.9.1 UI refinements

- Fixed the transaction category picker so it remains open while typing and selecting options; outside clicks close it without an overlay blocking the modal.
- Added a selectable transaction date to both new and edited transactions (defaults to today).
- Moved checklist completion controls to the right side, immediately before delete.
- Improved desktop side gutters and mobile footer centering.
- Refined the monthly/yearly summary amount layout for narrow screens.
- Removed rounded corners from native range slider tracks and thumbs.


## Phase 3.9.2 monthly transaction breakdown

- Monthly financial summaries now include a transaction ledger for every income and expense in the selected month.
- The ledger shows date, type, transaction details, and amount in BDT. Checklist-generated expenses display the original checklist title.
- Monthly A4 preview and PNG export include the same transaction breakdown and final income-minus-expenses calculation.
- The monthly report endpoint returns only the authenticated user's transactions for the selected month.


## Phase 3.9.3 updates

- Recent transactions can now open the edit form for checklist-linked expenses. Saving updates the linked checklist item and its expense together, including amount, title, description, date, and payment method.
- Monthly report tables now include a serial number and larger, more readable text.
- Renamed the report calculation label to “Summation” and the report dialog heading to “Preview”.
- Monthly and annual financial summary totals use a three-card row, including on narrow screens.
- A4 report summary totals use three cards in one row. The generated-by line sits beneath the calculation divider, with the developer credit aligned to the right.


## Phase 3.9.4 updates

- Monthly Income & Expense Details are ordered by creation time, newest first, so newly added records appear at the top without changing order on unrelated renders.
- Recent Transactions now show six records per page with Previous and Next controls; controls are shown only when another page is available.
- Monthly and yearly report queries now provide the Reports cache tag, so adding, editing, deleting or recording transactions automatically refreshes financial summaries without a manual reload.
