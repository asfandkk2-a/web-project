# Tutorly

Tutorly is a single-academy management application with separate Admin and Tutor
portals and two role-based dashboards. It uses React/Vite, Express and MongoDB.

## Run the project on your computer

Use Node.js 20+ and either an existing MongoDB Atlas database or a running
local MongoDB instance.

1. Open the project root in VS Code and install both sets of dependencies:

   ```bash
   npm run setup
   ```

2. Keep your existing `backend/.env` if it already contains a working MongoDB
   connection string. If you do not have one, copy `backend/.env.example` to
   `backend/.env`. The default is local MongoDB:

   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/tutorly
   CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173
   HOST=127.0.0.1
   ```

   If using Atlas, replace the URI with your private existing connection string.
   Never commit the .env file or credentials. MongoDB must be running/reachable
   before Tutorly starts.

3. **First time only:** create the first administrator in the terminal.

   ```bash
   npm run setup:admin
   ```

   Enter your name, academy, email and password when prompted. If an
   administrator already exists, use that account instead. Accounts already
   created under the previous invitation workflow remain valid.

4. Start both the backend and frontend together in a single terminal:

   ```bash
   npm run dev
   ```

   Open http://localhost:5173. The frontend sends API requests through Vite's
   same-origin proxy. There is no need to start a second backend terminal.
   Press Ctrl+C to stop both services. The backend does not pretend to be
   ready when the database cannot connect.

   Alternatively, build and run the application on a single HTTP port:

   ```bash
   npm run build
   npm start
   ```

   Open http://127.0.0.1:5000 (or the configured backend port). For a separately
   deployed frontend, set VITE_API_URL to the deployed API URL ending in /api
   when building, and set CLIENT_URL and HOST on the backend appropriately.

## Deploy the full app on Vercel

Vercel builds the React frontend and routes same-origin `/api/*` requests to
the Express handler in `api/index.js`. The local development commands above
remain unchanged. Vercel installs both frontend and backend dependencies.

1. Create a separate MongoDB Atlas database for your hosted demonstration,
   preferably a free cluster with a dedicated, strongly authenticated database
   user restricted to the Tutorly database. Do not expose the MongoDB server
   running on your PC, and do not commit database credentials.
2. Configure Atlas network access for the Vercel deployment. See the
   [Atlas/Vercel integration guide](https://www.mongodb.com/docs/atlas/reference/partner-integrations/vercel/).
3. In the Vercel project settings, add `MONGODB_URI` as a server-only environment
   variable using the Atlas driver URI with the database name `tutorly`. Enable
   Preview for the `tutor-dashboard` branch (Production as needed). Redeploy.
   Do not use a `VITE_` prefix for database credentials.
4. Visit `/api/health` on the deployed URL; it should return JSON indicating
   the database is connected. An unauthenticated `/api/sessions` request must
   return 401.
5. A new Atlas database does not contain your existing local accounts or data.
   To create its first admin, set the same Atlas URI temporarily as
   `MONGODB_URI` in your local terminal and run `npm run setup:admin`. Close
   that terminal afterward. Keep the local `backend/.env` unchanged. Use the
   new admin credentials at `/#/admin/login` on your deployed site.

## Admin and Tutor portals

- The landing screen is the Admin sign-in shown in the supplied design. Sign in with the administrator email and password from the setup command.
- New tutors can select **Tutor portal** or **Sign up** on the landing page, enter their
  name, email and password, and open their own read-only dashboard. No
  invitation code is required. Each sign-up creates a new tutor record.
- If a tutor's record already exists, sign-up cannot claim it by email.
  In **Tutors**, select **Create login** for that record and set a password.
  Privately give the tutor their login email and password.
- Admin and Tutor have separate sign-in screens at `/#/admin/login` and
  `/#/tutor/login`. The server checks that credentials match the selected
  portal and selects the dashboard using the stored account role. No
  invitation code is required. Public sign-up is for tutors only. The original design’s Google sign-in button is replaced by a working portal-switch link; Google OAuth and email password recovery are not configured. Dashboard counts and charts use database records, not the Figma sample figures.
- Assign students to tutors under **Students**, create classes under
  **Schedule**, and add tutor payouts under **Payments → Tutor payouts**.

Tutor accounts can view their own profile, assigned students, weekly classes
(with start/end times), and tutor payouts. Administrators manage all records.
The API enforces these restrictions regardless of which interface is used.
Tutors cannot register themselves by claiming an existing tutor record, edit
academy records, inspect other tutor records, or promote themselves to admin.
New tutors start without assigned students, classes or payouts until an
administrator adds them. Public sign-up never creates administrator accounts.

## Upgrading existing Tutorly data

- Keep the existing MongoDB database and backend/.env. Existing MongoDB
  accounts, tutors, students, classes and payments are not deleted or migrated.
- The original pre-authentication frontend stored sign-ins in browser
  storage; those are not server accounts. Run the administrator setup command
  once if you have never created a server administrator.
- Previously generated invitations are no longer used.
- Existing classes that have only a teacher name remain administrator-only
  until you use **Link tutor** on Schedule. Newly created classes link by ID.
- Student fees/message notes stored only in the old browser version are not
  automatically imported. Old student fees are not tutor payouts.
- The timetable follows a weekly day/start/end model. The payment currency
  is USD, consistent with the existing student-fee UI; the separate tutor
  hourly-rate field remains in rupees.

## Validation

```bash
npm test
npm run build
```

Backend tests exercise HTTP routing and middleware with mocked database
models. Verify the live MongoDB connection and two real tutor accounts
locally before demonstrating. This is a local course project, not a
production-ready multi-academy system.
