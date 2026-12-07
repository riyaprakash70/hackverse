# Hackverse

A hackathon platform with three spaces: **participants**, **admins** and **judges**.
React + Vite + Framer Motion on the front, a small Node.js REST API on the back (no extra packages needed).

## Run it

```bash
npm install
npm run dev        # starts the API on :5000 and the website on :5173
```

Open http://localhost:5173. The first start fills the database with demo data.

| Role | Email | Password |
|---|---|---|
| Participant | participant@hackverse.com | password123 |
| Admin | admin@hackverse.com | admin123 |
| Judge | judge@hackverse.com | judge123 |

The login page also has one-click demo buttons. To sign up as an admin or judge yourself, use the staff code `hackverse-staff`.

Other commands: `npm run server` (API only) - `npm test` (18 API tests) - `npm run build` then `npm start` (serves the built site and the API together on :5000).

## What the backend does

- **Accounts:** sign up, log in, edit profile, change password. Passwords are hashed with scrypt; sessions are signed tokens (JWT, 7 days).
- **Roles:** every route checks the role on the server. Suspended users are locked out immediately. Admin/judge sign-up needs a staff code.
- **Hackathons:** admins create, edit, delete and change status. Participants register or withdraw (deadline, status and seat limit are enforced).
- **Teams:** create, join with a team ID (max 4), invite by email (accept/decline from notifications), remove members, leave, delete.
- **Submissions:** drafts, final submit, edit until judged, links validated.
- **Judging:** judges see only what is assigned to them, score five criteria out of ten, and the final score is the average of all judges.
- **Results:** admin announces winners, certificates are issued with a code anyone can check at `/verify`.
- **Also:** announcements, notifications, contact inbox, live analytics, rate limiting on login/sign-up/contact.

Data is saved to `server/data/db.json` (created automatically). Delete that file to reset the demo.
The data layer is intentionally small (`server/lib/store.js`), so moving to MongoDB or SQL later means changing the route files, not the website.

## What is new on the website

- Every public page has an animated header, and new features: hackathon search/filter/sort, details with tabs, live countdown and seat bar, share and add-to-calendar, challenge filters, animated prize podium, schedule timeline, FAQ accordion, certificate verification page, animated 404.
- Login/register: animated side panel, show/hide password, strength meter, inline errors.
- Dashboards: sliding sidebar highlight, live badges, count-up stats, loading skeletons, empty states, charts, **Ctrl/Cmd + K** quick jump, **dark mode**, confirm dialogs, CSV export of participants, live preview while creating a hackathon, animated scoring gauge.

## Deploying (read this first)

Copy `.env.example` to `.env` and set at least:

```
NODE_ENV=production
DEMO_MODE=false          # removes the passwordless demo logins
SEED_DEMO=false
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=a-long-password
STAFF_CODE=your-own-secret
JWT_SECRET=a-long-random-string
```

Then `npm run build && npm start`. Note: the data file lives on the server's disk, so host it somewhere with a persistent disk (not a serverless platform).

## Folders

```
server/   index.js (start) - app.js (wiring) - routes/ - lib/ - seed.js - test/
src/      api.js (calls the backend) - context.jsx (login, toasts) - pages/ - components/
```
