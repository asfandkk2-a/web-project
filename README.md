# Tutorly

Tutorly is a React/Vite frontend and Express/MongoDB backend for a single academy.
Administrators manage tutors, students, recurring classes, student fees, and tutor
payouts. Tutors have a read-only workspace showing their own records.

## Frontend

```bash
npm install
npm run dev
```

Copy the root `.env.example` to `.env` and configure:

```env
VITE_API_URL=http://localhost:5000/api
```

For a deployed frontend, set `VITE_API_URL` to the HTTPS backend URL ending in
`/api`.

## Backend

Copy `backend/.env.example` to `backend/.env`. Set a private MongoDB URI,
the trusted frontend origin, and a strong administrator setup code.

```env
PORT=5000
MONGODB_URI=your_private_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
ADMIN_SETUP_CODE=generate_your_own_long_random_code
```

Use a long random code (for example, generate one locally with
`node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`).
Never publish it, embed it in frontend code, or commit either .env file.
For production, deploy the backend before the frontend, configure the correct
HTTPS frontend origin, and ensure the MongoDB indexes are created.

```bash
cd backend
npm install
npm run dev
```

## Set up the administrator and tutors

1. On the sign-in screen, click **Create an account** and select
   **Administrator**. Use the privately configured setup code.
2. Sign in. Add tutor records on **Tutors** with their real work emails.
3. For each tutor, click **Invite tutor** and share the one-time invitation
   code privately. It expires after seven days; generating another invalidates
   the previous code.
4. The tutor selects **Tutor** when creating an account and enters the
   matching work email and invitation. The server links the account to that
   tutor's unique database ID, not a freely supplied name.
5. Assign students and create classes through the administrator dashboard.
6. Under **Payments → Tutor payouts**, add a payment for a selected tutor.
   It starts Pending; only administrators can mark it Paid.

Tutor accounts can read their own profile, assigned students, linked weekly
classes (with start/end times) and tutor payouts. They cannot add, edit, or
delete academy records, inspect other tutors' records, view student fees or
admin message notes, or grant themselves administrator access.

The timetable reflects the existing weekly day/start/end model, not dated
attendance history. The payment currency is USD, consistent with the existing
student-fee UI; the separate legacy tutor hourly-rate field remains in rupees.

## Upgrade from the old version

- The previous frontend stored accounts/passwords in browser storage and used
  public database endpoints. Those old sign-ins are no longer trusted. Create
  a new administrator account and issue tutor invitations.
- Existing MongoDB tutor and student records are preserved. Student assignments
  already use tutor IDs.
- Existing class records may contain only a teacher name. For privacy, these
  are administrator-only until an administrator uses **Link tutor** on the
  Schedule page. Newly created classes always use the tutor ID.
- Previously entered student fees and message notes were browser-local. They
  have not been automatically imported into MongoDB, and old fee payments are
  **not** automatically treated as tutor payouts. Before switching versions,
  an administrator should back up any real local fee/message records and
  recreate them through the new admin pages; then remove the old local data
  and obsolete plaintext browser-local account store from trusted devices.
- Public access to the full schedule has been replaced with account sign-in
  to prevent tutors or visitors from bypassing per-tutor access.
- This retains the original single-academy architecture. Multi-academy tenancy
  is not implemented. Anyone given the administrator setup code can register
  as an administrator; keep that code private and unset it after provisioning
  authorized admins. For production consider a shared rate limiter, account
  recovery, and operational security monitoring.

## Validation

```bash
npm run build
cd backend
npm test
```

The backend tests exercise actual HTTP routing and middleware with mocked
database models: anonymous requests, two isolated tutor identities, direct
record access, denied tutor mutations, administrator access, signup
authorization and password hashing. A real MongoDB deployment should be
tested using two invited tutor accounts before releasing the feature.
