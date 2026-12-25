# 🏠 PGConnect NCR — Verified PG Discovery, Interested Seeker Community & Roommate Matchmaking

**PGConnect** is a full-stack, zero-brokerage **PG (Paying Guest) discovery and roommate matchmaking platform** purpose-built for Gurgaon NCR hubs (**Cyber City, Sector 22, DLF Phase 2/3, Udyog Vihar, and Golf Course Road**).

It enforces **strict role-based authentication and separation** between **Seekers (Users)** and **PG Owners**, features a **Dark & Light Mode Gen-Z aesthetic UI**, and runs a **real-time sync engine** across browser tabs and backend APIs.

---

## ✨ What PGConnect Does (Core Features)

### 1. 🔐 Role-Based Authentication (Seeker vs PG Owner)
Authentication happens upfront and tailors the entire app experience based on role:
- **Google Sign-In + verified email**: Password registrations must verify an emailed link before login. Google accounts are accepted only when Google confirms the email address.
- **Seeker (`USER`)**:
  - Sees **only Seeker features**: Explore PGs, Who's Interested in PGs, Roommate Matching, Saved Shortlist, Profile, Notifications, and Live Chat.
  - Owner listing tools and Owner Dashboard are hidden from Seeker navigation and role-gated.
- **PG Owner (`PG_OWNER`)**:
  - Sees **only Owner Studio features**: Owner Dashboard, List New PG Wizard, User Inquiry Management, and Tenant Chat.
  - Roommate discovery and Seeker-only pages are gated cleanly with an Owner notice.
- **1-Click Demo Mode + Full Email Sign Up/Login**:
  - Works out of the box with dev JWT tokens (`dev-roommate-*`, `dev-owner-*`, `dev-admin`) or full Supabase Auth when configured.

### 2. 🔥 PG Discovery + "Who's Interested in This PG" (Connect & Chat)
On `/pgs` and `/pgs/[id]`:
- Browse verified Gurgaon PGs with locality, gender, sharing type, metro proximity, amenities, and budget filters (Grid & Map views).
- **See Who's Interested in Each PG**: Every PG shows live seekers currently interested in that property (with budget, move-in timeline, diet/vibe tags, and notes).
- **Mark Yourself Interested**: Seekers can click **"+ I'm Interested"** (with an optional note) to appear in that PG's community list in real-time.
- **Send Connection & Start Conversation**: Click **Connect** to send a connection request and **Chat** to immediately open a real-time conversation with another seeker eyeing the same PG!
- **Send Inquiry to Owner**: Seekers can pick sharing preference, move-in date, and send an inquiry directly to the PG Owner's Dashboard.

### 3. 🧑‍🤝‍🧑 Roommate Matchmaking (`/roommates`)
- Compatibility matching based on target locality, budget range, diet, sleep schedule, work mode, and smoking habits.
- New Seeker signups and profile updates (`Discoverable` toggle) automatically reflect in the live Roommates pool.

### 4. 🏢 PG Owner Studio (`/owner/dashboard` & `/list-your-pg`)
- **3-Step PG Listing Wizard**: Owners can publish new PGs with room pricing, amenities, and tenant rules — newly published PGs appear immediately on `/pgs` and the homepage.
- **Real-Time User Inquiry Management**: Incoming inquiries from Seekers arrive live in the Owner Dashboard. Owners can filter by status and mark inquiries as **Accepted**, **Visit Scheduled**, **Contacted**, **Declined**, or jump straight into **Reply in Chat**.
- **Property Controls**: Toggle listing status (`ACTIVE` / `FULL`), boost featured placement, or delete listings.

### 5. 💬 Real-Time Chat & Notifications (`/messages`, `/notifications`)
- Split-view responsive chat UI with live typing/send, read ticks, search, and deep-linking (`?to=...&name=...&type=...`).
- Cross-tab real-time synchronization via `BroadcastChannel` + `localStorage` + `CustomEvents` (plus backend REST polling when connected).
- Role-aware live notifications bell badge.

### 6. 🌗 Dark Mode + Light Mode + Gen-Z Responsive UI
- Built with Tailwind CSS v4 custom theme variables (`@custom-variant dark`), glassmorphic panels, neon-aurora glows, micro-animations, and a persistent **Dark/Light Mode toggle** in the Navbar.
- Mobile-first responsive design with a role-adaptive bottom navigation bar on mobile/tablet screens.

---

## 🏗️ Architecture & Monorepo Structure

```text
PgConnect/
├── web/                      # Next.js 16 (App Router, React 19, Tailwind CSS v4)
│   ├── src/app/              # Pages: /, /auth/*, /pgs, /pgs/[id], /roommates,
│   │                         #        /messages, /saved, /profile, /notifications,
│   │                         #        /owner/dashboard, /list-your-pg, /admin
│   ├── src/components/       # Navbar (role-adaptive + theme toggle), Footer, AuthModal
│   └── src/lib/              # auth-context, theme-context, realtime-store, api, supabase
├── api/                      # FastAPI (Python 3.12+, SQLAlchemy Async, Alembic, Pydantic)
│   ├── app/api/v1/           # REST endpoints (/pgs, /owner, /matches, /connections, /messages, /notifications, /admin)
│   ├── app/core/             # Auth, JWT/Dev-token verification, ASGI RequestIdMiddleware
│   ├── app/models/           # PostgreSQL SQLAlchemy models
│   └── app/services/         # Business logic & deterministic roommate matcher
├── worker/                   # Background async worker (Redis queue & notifications)
├── packages/
│   └── api-client/           # Shared typed TypeScript API client used by web
├── infra/
│   └── docker-compose.yml    # Full 5-service stack: postgres, redis, api, worker, web
└── README.md
```

### High-Level Request Flow
1. **Frontend (`web`)**: Next.js client interacts with `realtime-store.ts` for instant cross-tab UI reactivity and calls `packages/api-client` (`NEXT_PUBLIC_API_BASE_URL`, default `http://localhost:8000`) with Bearer JWT/dev tokens.
2. **Backend (`api`)**: FastAPI validates role permissions (`require_role(UserRole.PG_OWNER)` / `UserRole.USER`), persists state to PostgreSQL via async SQLAlchemy, and emits notification/lead records.
3. **Worker (`worker`)**: Connects to Redis & PostgreSQL for asynchronous background notification/email jobs.

---

## 🛠️ Tech Stack

- **Frontend**: Next.js 16.4.3 (`--webpack`), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Supabase JS
- **Backend**: FastAPI, Uvicorn, SQLAlchemy (AsyncPG), Alembic, Pydantic v2, PostgreSQL 16, Redis 7
- **Infrastructure**: Docker, Docker Compose (multi-stage builds)

---

## 🚀 How to Run the Project

### Option 1: Run Everything with Docker Compose (Recommended)

Make sure **Docker Desktop** is running, then from the repository root:

```bash
docker compose --env-file .env -f infra/docker-compose.yml up --build -d postgres redis worker web
```

On Windows, run the API in a separate PowerShell terminal so it can reach Supabase's
direct IPv6 database endpoint:

```powershell
cd api
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Docker Compose reads the root `.env` when passed with `--env-file`. Set `DATABASE_URL`
and optionally `DATABASE_URL_DIRECT` there. The API's Alembic migrations use
`DATABASE_URL_DIRECT` when it is set. To run the API in a container instead, use the
`container-api` profile only when the container network can reach the configured
database endpoint.

The Compose command starts these four services:
- **Frontend (`web`)**: [http://localhost:3000](http://localhost:3000)
- **PostgreSQL (`postgres`)**: `localhost:5432`
- **Redis (`redis`)**: `localhost:6379`
- **Background Worker (`worker`)**
- Start the **Backend API** separately as shown above: [http://localhost:8000](http://localhost:8000) (Swagger Docs at [http://localhost:8000/docs](http://localhost:8000/docs))

#### Authentication setup

Apply database changes with `alembic upgrade head` from `api`. Configure the following environment values before enabling these flows. For local API runs, put backend values in `api/.env` (or export them in the shell); for local web runs, put `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `web/.env.local`. Docker Compose reads the root `.env`.
- `GOOGLE_CLIENT_ID` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`: the same Google OAuth Web client ID. Add your web app's origins (for example `http://localhost:3000`) in Google Cloud Console.
- `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USERNAME`, `EMAIL_SMTP_PASSWORD`, and `EMAIL_FROM_ADDRESS`: SMTP delivery for one-hour email-verification links. For Gmail, use an App Password (not your Google account password).
- `FRONTEND_URL`: public frontend origin used in verification links.

Password registration stays disabled until SMTP is configured; Google sign-in does not need SMTP because Google supplies a verified email claim.

#### Listing photo storage

PG Owner listing photos are uploaded through the authenticated API to Cloudflare R2; image bytes are not stored in PostgreSQL. The API converts JPEG, PNG, and WebP uploads to metadata-free WebP, resizes them to fit within 1920 × 1440 pixels, and stores them with long-lived cache headers. Uploads are limited to 8 images per request, 10 MB per image, and 30 MB total.

Create an R2 bucket, enable public delivery through an R2 public URL or custom domain, and set these server-only values in the root `.env` (Docker) or `api/.env` (local API):

- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_PUBLIC_URL` — the HTTPS base URL that serves objects from the bucket

Never put R2 credentials in `NEXT_PUBLIC_*` variables. The API stores only the resulting public image URLs in listing media records.

To stop all containers:
```bash
docker compose --env-file .env -f infra/docker-compose.yml down
```

---

### Option 2: Run Locally Without Docker (Dev Mode)

#### Prerequisites
- **Node.js 20+** and **npm**
- **Python 3.12+** (with virtual environment)
- *(Optional)* PostgreSQL & Redis if running full backend persistence; the frontend also works seamlessly in **Dev/Demo sync mode** even without Supabase keys!

#### 1. Start the FastAPI Backend (`api`)

On Windows PowerShell:
```powershell
cd api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

On macOS/Linux:
```bash
cd api
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Verify backend health at [http://localhost:8000/health](http://localhost:8000/health) or API docs at [http://localhost:8000/docs](http://localhost:8000/docs).

#### 2. Start the Next.js Frontend (`web`)

Open a second terminal:
```bash
cd web
npm install
npm run dev
```

> **Note (Windows):** The `dev` and `build` scripts in `web/package.json` intentionally pass `--webpack` (`next dev --webpack` / `next build --webpack`) for full Tailwind v4 stability on Windows.

Open [http://localhost:3000](http://localhost:3000) in your browser!

#### 3. Production Build Check (Frontend)
```bash
cd web
npm run build
npm run start
```

---

## 🧪 How to Test All Flows (Walkthrough)

1. **Test Authentication & Role Separation**:
   - Visit `http://localhost:3000` (if signed in, click your avatar → **Sign Out** to view the landing role selector).
   - Toggle **Dark / Light Mode** using the Sun/Moon icon in the Navbar.
   - Click **1-Click Seeker Demo (Aarav)** or register a new Seeker account at `/auth/register?role=seeker`.
   - Notice the Navbar shows **only** `Explore PGs`, `Roommates`, `Messages`, and `Saved`.
2. **Test "Who's Interested in PG" → Connect → Chat**:
   - Go to `/pgs`, click **"+ I'm Interested"** on any PG, or open `/pgs/pg-cyber-hub-1`.
   - Scroll to **"Who's Interested in This PG"** — click **Connect** next to a fellow seeker, then click **Chat** to open a live conversation in `/messages`.
3. **Test Seeker Inquiry → PG Owner Studio (Cross-Tab Real-Time!)**:
   - On `/pgs/pg-cyber-hub-1`, click **Send Inquiry / Book Visit** and submit an inquiry.
   - Open a second browser tab (or switch accounts via the Navbar role pill → **Rajesh Sharma (PG Owner Demo)**) and go to `/owner/dashboard`.
   - Your newly submitted inquiry appears immediately under **User Inquiries & Visit Requests**! Click **Accept**, **Schedule Visit**, or **Reply in Chat**.
4. **Test Live PG Publishing**:
   - As PG Owner, open `/list-your-pg`, complete the 3-step wizard, and publish a PG.
   - Open `/pgs` in another tab — the newly listed PG appears instantly!

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` if setting up PostgreSQL / Supabase manually:

| Variable | Description | Default / Example |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | FastAPI backend base URL | `http://localhost:8000` |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional Supabase project URL | *(leave empty for local dev mode)* |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional Supabase anon key | *(leave empty for local dev mode)* |
| `DATABASE_URL` | Async PostgreSQL connection string | `postgresql+asyncpg://postgres:postgres@localhost:5432/pgconnect` |
| `REDIS_URL` | Redis connection string for worker | `redis://localhost:6379/0` |
| `API_CORS_ORIGINS` | Allowed frontend origins | `["http://localhost:3000"]` |

---

## 📡 Key API Endpoints (`/api/v1`)

| Domain | Endpoints |
|---|---|
| **Users** | `GET /users/me`, `PATCH /users/me` |
| **Profiles & Matching** | `GET /profiles/me`, `POST /profiles`, `PATCH /profiles/me`, `GET /matches/roommates` |
| **PG Listings** | `GET /pgs`, `GET /pgs/{id}`, `POST /pgs`, `PATCH /pgs/{id}`, `POST/DELETE /pgs/{id}/save`, `POST /pgs/{id}/interest` |
| **Owner Portal** | `GET /owner/listings`, `GET /owner/leads`, `GET /owner/inquiries`, `POST /owner/listings/{id}/promote` |
| **Connections & Chat** | `POST /connections`, `GET /connections`, `GET /messages/conversations`, `POST /messages/conversations/{id}/messages` |
| **Notifications** | `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/read-all` |
| **Admin** | `GET /admin/listings/pending`, `POST /admin/listings/{id}/approve`, `POST /admin/listings/{id}/reject`, `GET /admin/reports` |

---

Built for Gurgaon seekers & hosts — Zero brokerage, verified spaces, real-time connections.
