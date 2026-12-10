# TaskBuddy — Task Management Application

A responsive task manager based on the supplied TaskBuddy interface. Built with React, TypeScript, Vite and Supabase.

## Features
- Create, read, update, complete and delete tasks.
- Priority levels: Low, Medium and High.
- Categories, search, and All / Active / Completed filters.
- Completion progress indicator.
- Responsive desktop and mobile layout.
- Supabase email/password authentication and user-scoped task storage.
- Supabase Realtime subscription refreshes tasks when database changes arrive.

## Run locally
1. Install Node.js (20 or later recommended).
2. Extract the ZIP and open the `taskbuddy` folder in VS Code.
3. Open the terminal in that folder.
4. Run:
   ```bash
   npm install
   ```
5. Configure Supabase as described below before starting the app.
6. Run:
   ```bash
   npm run dev
   ```
8. Open the local URL printed by Vite (usually http://localhost:5173).

## Configure Supabase
1. Create a Supabase project.
2. In the Supabase SQL Editor, run `supabase/migrations/001_tasks.sql`.
3. In Supabase Authentication, enable Email provider.
4. In Project Settings > API, copy the Project URL and anon/public key.
5. Copy `.env.example` to `.env` and add your project URL and anon/public key:
   ```
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
6. Restart `npm run dev`.
7. Sign up using the app. If email confirmation is enabled, confirm the email before signing in.
8. Enable Realtime for `public.tasks` in Supabase Database > Replication if it is not already enabled.

## Build
```bash
npm run build
npm run preview
```

## Notes
- Supabase mode uses the anon/public key in the frontend and relies on Row Level Security. Never put a Supabase service-role key in a frontend `.env`.
- The SQL migration creates the table and per-user RLS policies. Review policies before production deployment.
