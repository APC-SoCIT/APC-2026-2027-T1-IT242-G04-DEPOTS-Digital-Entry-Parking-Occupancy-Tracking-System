# DEPOTS – Digital Entry & Parking Occupancy Tracking System

An RFID-based smart parking management system for **Asia Pacific College (APC)** that automates vehicle entry, monitors parking occupancy in real time, and provides centralized parking analytics.

---

## 📌 Project Overview

DEPOTS replaces APC's current manual parking process — where guards check stickers and write entries in logbooks — with an integrated digital solution using:

- **RFID cards** for fast, secure entry
- **AI camera (YOLOv5)** for real-time occupancy detection
- **LED indicators** (green = free, red = occupied) for driver guidance
- **Web dashboards** for BMO Admin and Security Guard
- **Digital records** replacing the manual logbook

This system is currently in the **design and partial prototype phase** (MSYADD1 AY 2026–2027).

---

## 🌐 Live Prototype (Deployed)

| Service | URL | Status |
|---------|-----|--------|
| **Frontend (Vercel)** | https://depots-frontend.vercel.app | ✅ Live |
| **Backend (Render)** | https://depots-backend.onrender.com | ✅ Live |
| **Database (Supabase)** | Supabase PostgreSQL (cloud) | ✅ Connected |

**⚠️ Note:** The free-tier backend spins down after 15 minutes of inactivity. The first request may take ~50 seconds to wake up.

---

## 👥 Team – LostOnes

| **Name** | **Role** |
|----------|----------|
| John Patrick Cabigan | Project Leader / Product Owner |
| Mark Benedict Ani | Scrum Master |
| Mark Revin Barbon | Development Team |
| Eduard Florence Serna | Development Team |

**Adviser:** Sir Carl Dominique Bueno  
**Consultant:** Sir Joe Gene Quesada

---

## 🏗️ System Architecture

| **Layer** | **Technology** |
|-----------|----------------|
| Frontend | Vue.js + Tailwind CSS |
| Backend | Nest.js (JavaScript) |
| Database | Supabase (PostgreSQL) |
| Authentication | JWT + bcrypt |
| Communication | REST API |
| Hosting (Prototype) | Vercel (Frontend) + Render (Backend) |
| Hosting (Full Deployment) | APC Proxmox (reserved for finalized system) |
| Version Control | GitHub |

---

## 📁 Repository Structure
APC-2026-2027-T1-IT242-G04-DEPOTS/
├── depots-frontend/
│ ├── src/
│ │ ├── assets/
│ │ ├── components/
│ │ ├── router/
│ │ │ └── index.js
│ │ ├── stores/
│ │ ├── views/
│ │ │ ├── Landing.vue
│ │ │ ├── Login.vue
│ │ │ ├── RegisterBMO.vue
│ │ │ ├── Dashboard.vue
│ │ │ ├── Registration.vue
│ │ │ ├── Analytics.vue
│ │ │ ├── GuardDisplay.vue
│ │ │ ├── VisitorTablet.vue
│ │ │ └── HeadDashboard.vue
│ │ ├── App.vue
│ │ ├── main.js
│ │ └── style.css
│ ├── package.json
│ ├── vite.config.js
│ └── index.html
├── depots-backend/
│ ├── src/
│ │ ├── auth/
│ │ │ ├── dto/
│ │ │ ├── guards/
│ │ │ ├── strategies/
│ │ │ ├── auth.controller.ts
│ │ │ ├── auth.module.ts
│ │ │ └── auth.service.ts
│ │ ├── supabase/
│ │ │ ├── supabase.module.ts
│ │ │ └── supabase.service.ts
│ │ ├── users/
│ │ │ ├── dto/
│ │ │ ├── users.controller.ts
│ │ │ ├── users.module.ts
│ │ │ └── users.service.ts
│ │ ├── app.module.ts
│ │ └── main.ts
│ ├── package.json
│ ├── tsconfig.json
│ └── vercel.json
├── docs/
│ ├── diagrams/
│ ├── test-cases/
│ └── research-paper/
└── README.md



---

## 🖥️ Available Screens

| **#** | **Screen** | **Route** | **Access** |
|-------|------------|-----------|------------|
| 1 | Landing Page | `/` | Public |
| 2 | Login | `/login` | BMO Admin / Head Admin |
| 3 | BMO Registration | `/register-bmo` | Public |
| 4 | Admin Dashboard | `/dashboard` | BMO Admin |
| 5 | Vehicle Registration | `/registration` | BMO Admin |
| 6 | Analytics | `/analytics` | BMO Admin |
| 7 | Guard Display | `/guard-display` | Public (no login) |
| 8 | Visitor Tablet | `/visitor-tablet` | Public (no login) |
| 9 | Head Admin Dashboard | `/head-dashboard` | BMO Head Admin |

---

## 🔌 Backend API Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Submit registration request (status: pending) |
| POST | `/api/auth/login` | Public | Login and receive JWT token |
| GET | `/api/auth/me` | Authenticated | Get current user info |
| GET | `/api/users/pending` | Head Admin | List pending registration requests |
| GET | `/api/users/approved` | Head Admin | List approved users |
| PATCH | `/api/users/:id/approve` | Head Admin | Approve a pending user |
| PATCH | `/api/users/:id/reject` | Head Admin | Reject a pending user |

---

## 🔐 Test Credentials

| Role | APC ID | Password |
|------|--------|----------|
| Head Admin | `99999` | `head123` |

**New users** can register at: https://depots-frontend.vercel.app/register-bmo

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Git

### Frontend Setup

```bash
# 1. Clone the repository
git clone https://github.com/APC-SoCIT/APC-2026-2027-T1-IT242-G04-DEPOTS-Digital-Entry-Parking-Occupancy-Tracking-System.git

# 2. Go into the frontend folder
cd depots-frontend

# 3. Install dependencies
npm install

# 4. Create .env file
echo "VITE_API_URL=https://depots-backend.onrender.com" > .env

# 5. Run the development server
npm run dev

# 1. Go into the backend folder
cd depots-backend

# 2. Install dependencies
npm install

# 3. Create .env file with:
#    SUPABASE_URL=...
#    SUPABASE_PUBLISHABLE_KEY=...
#    SUPABASE_SECRET_KEY=...
#    JWT_SECRET=...
#    JWT_EXPIRES_IN=7d
#    PORT=3000

# 4. Run the development server
npm run start:dev

# Frontend
cd depots-frontend
vercel --prod

# Backend (redeploy from Render dashboard)
# Or push to fork → Render auto-deploys



---

### 📌 WHAT'S NEW IN THIS README

| Addition | Why |
| :--- | :--- |
| **Live Prototype URLs** | Panel can access the deployed app |
| **Backend folder structure** | Shows the full stack in the repo |
| **API Endpoints table** | Documents all available endpoints |
| **Test credentials** | Head Admin login for testing |
| **Frontend + Backend setup** | Both setup instructions |
| **Deployment info** | How each layer is deployed |
| **Backend in repo tree** | Reflects the current structure |

---

### 📌 HOW TO UPDATE

```bash
cd /workspaces/APC-2026-2027-T1-IT242-G04-DEPOTS-Digital-Entry-Parking-Occupancy-Tracking-System
cat > README.md << 'EOF'
[PASTE THE README CONTENT ABOVE]
EOF
git add README.md
git commit -m "Update README with live links, backend, and API docs"
git push origin main