# Tutorly

## Frontend

Install dependencies and start the Vite development server:

```bash
npm install
npm run dev
```

Create a root `.env` file for the frontend (copy `.env.example`) and set:

```env
VITE_API_URL=http://localhost:5000/api
```

## Backend

The Express API is in `backend/`. Configure `backend/.env` using `backend/.env.example`:

```env
PORT=5000
MONGODB_URI=your_private_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
```

Then run:

```bash
cd backend
npm install
npm run dev
```

The frontend currently reads and writes **tutors and students** through the MongoDB API. Authentication, sessions, payments, and messages are still browser-local and are not stored in MongoDB yet.

Never commit either `.env` file or share MongoDB credentials. For a deployed frontend, set `VITE_API_URL` in the hosting provider to the public URL of your deployed backend API (ending in `/api`).
