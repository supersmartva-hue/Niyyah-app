# Smart Productivity & Salah Reminder Platform

Full spec: [readme.md](./readme.md). This is the MVP vertical slice: **Auth + Task Management + Smart Reminders + Salah (Prayer) Module**.

## Stack

- `frontend/`: React + TypeScript + Vite + Tailwind CSS + Shadcn-style UI + Firebase Auth
- `backend/`: Node.js + Express + TypeScript + Prisma + PostgreSQL, Firebase Admin (token verification), AlAdhan API proxy

## Getting Started

### 1. Database

Create a PostgreSQL database (e.g. via Supabase) and copy its connection string.

```bash
cd backend
cp .env.example .env   # fill in DATABASE_URL and Firebase Admin credentials
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev             # http://localhost:4000
```

### 2. Firebase project

Create a Firebase project, enable Email/Password and Google sign-in providers, and:
- Generate a service account key for the **backend** `.env` (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
- Copy the web app config into the **frontend** `.env` (`VITE_FIREBASE_*`)

### 3. Frontend

```bash
cd frontend
cp .env.example .env   # fill in VITE_FIREBASE_* and VITE_API_BASE_URL
npm install
npm run dev              # http://localhost:5173
```

### Local dev without real credentials

Set `DEV_AUTH_BYPASS=true` in `backend/.env` and `VITE_DEV_AUTH_BYPASS=true` in `frontend/.env` to skip real Firebase token verification with a fixed dev user. **Never enable this in production.**

## What's implemented (MVP slice)

- Auth: sign up, login, logout, forgot password, Google sign-in, email verification banner
- Profile: name, timezone, country/city, language, theme, prayer-module enable toggle
- Tasks: full CRUD, default + custom categories, priority, due date/time, status, duplicate/archive/complete/restore, filters
- Smart Priority Scoring: `GET /api/tasks?sort=smart` ranks tasks by urgency/age/history
- Smart Reminder System: reminders CRUD, complete/snooze/reschedule/skip, snooze presets
- Intelligent Notification Engine: automatic reminder checkpoints generated per task based on priority (backend data only — push delivery not wired up yet)
- Salah Module: prayer times via AlAdhan, next-prayer countdown, today's schedule, prayer settings (enable/method/notification type/offset)
- Smart Daily Planner dashboard widget combining today's tasks, upcoming deadlines, reminders, and next prayer

## Roadmap (not built yet)

Habit Tracking, Focus Mode, Calendar Module, Analytics Dashboard, Gamification, Notification Center, advanced Search & Filtering, Workload Balancer, Productivity Pattern Detection, live Firebase Cloud Messaging push delivery, deployment to Vercel/Supabase.
