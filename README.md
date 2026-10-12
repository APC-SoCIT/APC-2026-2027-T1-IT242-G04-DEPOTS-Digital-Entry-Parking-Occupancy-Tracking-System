# DEPOTS – Digital Entry & Parking Occupancy Tracking System

An RFID-based smart parking management system for **Asia Pacific College (APC)** that automates vehicle entry, monitors parking occupancy in real time, and provides centralized parking analytics.

---

## 📌 Project Overview

DEPOTS replaces APC's current manual parking process — where guards check stickers and write entries in logbooks — with an integrated digital solution using:

- **RFID cards** for fast, secure entry
- **AI camera (YOLOv5 with ANPR)** for real-time occupancy detection and plate verification
- **LED indicators** (green = free, red = occupied) for driver guidance
- **Role-based web dashboards** for BMO Admin, BMO User, Security Guard, and Registered Users
- **Digital records** replacing the manual logbook
- **Online vehicle self-registration** with OR/CR document upload
- **Account approval workflow** with role assignment and audit trail

This system is currently in the **design and prototype phase** (MSYADD1 AY 2026–2027).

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
| Mark Revin Barbon | Member Team |
| Eduard Florence Serna | Member Team |

**Adviser:** Sir Carl Dominique Bueno  
**Consultant:** Sir Joe Gene Quesada

---

## 🏗️ System Architecture

| **Layer** | **Technology** |
|-----------|----------------|
| Frontend | Vue.js 3 + Tailwind CSS + Vite |
| Backend | Nest.js (JavaScript) |
| Database | Supabase (PostgreSQL) |
| Storage | Supabase Storage (APC ID + OR/CR documents) |
| Authentication | JWT + bcrypt |
| Communication | REST API |
| Hosting (Prototype) | Vercel (Frontend) + Render (Backend) |
| Hosting (Full Deployment) | APC Proxmox (reserved for finalized system) |
| Version Control | GitHub |

---

## 📁 Repository Structure

    APC-2026-2027-T1-IT242-G04-DEPOTS/
    ├── depots-frontend/
    │   ├── src/
    │   │   ├── assets/
    │   │   ├── components/
    │   │   ├── router/
    │   │   │   └── index.js
    │   │   ├── stores/
    │   │   ├── views/
    │   │   │   ├── Login.vue
    │   │   │   ├── Register.vue
    │   │   │   ├── Dashboard.vue
    │   │   │   ├── Registration.vue
    │   │   │   ├── BmoUserDashboard.vue
    │   │   │   ├── HeadDashboard.vue
    │   │   │   ├── GuardDisplay.vue
    │   │   │   ├── Analytics.vue
    │   │   │   └── VisitorTablet.vue
    │   │   ├── App.vue
    │   │   ├── main.js
    │   │   └── style.css
    │   ├── package.json
    │   ├── vite.config.js
    │   └── index.html
    ├── depots-backend/
    │   ├── src/
    │   │   ├── auth/
    │   │   │   ├── dto/
    │   │   │   ├── guards/
    │   │   │   ├── strategies/
    │   │   │   ├── auth.controller.ts
    │   │   │   ├── auth.module.ts
    │   │   │   └── auth.service.ts
    │   │   ├── supabase/
    │   │   │   ├── supabase.module.ts
    │   │   │   └── supabase.service.ts
    │   │   ├── users/
    │   │   │   ├── dto/
    │   │   │   │   └── approve.dto.ts
    │   │   │   ├── users.controller.ts
    │   │   │   ├── users.module.ts
    │   │   │   └── users.service.ts
    │   │   ├── vehicles/
    │   │   │   ├── dto/
    │   │   │   ├── vehicles.controller.ts
    │   │   │   ├── vehicles.module.ts
    │   │   │   └── vehicles.service.ts
    │   │   ├── app.module.ts
    │   │   └── main.ts
    │   ├── package.json
    │   ├── tsconfig.json
    │   └── vercel.json
    ├── docs/
    │   ├── diagrams/
    │   ├── test-cases/
    │   └── research-paper/
    └── README.md

---

## 🖥️ Available Screens

| **#** | **Screen** | **Route** | **Access** |
|-------|------------|-----------|------------|
| 1 | Login | `/login` | Public |
| 2 | Register (self-registration + APC ID upload) | `/register` | Public |
| 3 | User Dashboard (with OR/CR upload) | `/dashboard` | Student / Faculty / Staff |
| 4 | Vehicle Registration | `/registration` | Student / Faculty / Staff |
| 5 | BMO User Dashboard (with printable logbook) | `/bmo-user-dashboard` | BMO User |
| 6 | BMO Admin Dashboard (with role assignment) | `/bmo-admin-dashboard` | BMO Admin |
| 7 | Guard Display | `/guard-display` | Security Guard |
| 8 | Analytics | `/analytics` | BMO User |
| 9 | Visitor Tablet | `/visitor-tablet` | Security Guard |

---

## 🔌 Backend API Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Self-registration (with APC ID upload) |
| POST | `/api/auth/login` | Public | Login and receive JWT token |
| GET | `/api/auth/me` | Authenticated | Get current user info |
| GET | `/api/users/pending` | BMO Admin | List pending account requests |
| GET | `/api/users/approved` | BMO Admin | List approved accounts |
| PATCH | `/api/users/:id/approve` | BMO Admin | Approve account + assign role |
| PATCH | `/api/users/:id/reject` | BMO Admin | Reject a pending account |
| POST | `/api/vehicles/register` | Student/Faculty/Staff | Submit vehicle registration (with OR/CR upload) |
| GET | `/api/vehicles/my-vehicles` | Student/Faculty/Staff | View own vehicles |
| GET | `/api/vehicles/pending` | BMO User | View pending vehicle registrations |
| PATCH | `/api/vehicles/:id/approve` | BMO User | Approve a vehicle |
| PATCH | `/api/vehicles/:id/reject` | BMO User | Reject a vehicle |

---

## 🔑 Test Credentials

| Role | APC ID | Password |
|------|--------|----------|
| BMO Admin | `APC-00001` | `admin123` |
| BMO User | `APC-BMO-001` | `test123` |
| Student | `APC-2024-001` | `test123` |

**New users** can register at: https://depots-frontend.vercel.app/#/register

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Git

### Frontend Setup

    git clone https://github.com/APC-SoCIT/APC-2026-2027-T1-IT242-G04-DEPOTS-Digital-Entry-Parking-Occupancy-Tracking-System.git
    cd depots-frontend
    npm install
    echo "VITE_API_URL=https://depots-backend.onrender.com" > .env
    npm run dev

### Backend Setup

    cd depots-backend
    npm install

Create a `.env` file with:

    SUPABASE_URL=...
    SUPABASE_PUBLISHABLE_KEY=...
    SUPABASE_SECRET_KEY=...
    JWT_SECRET=...
    JWT_EXPIRES_IN=7d
    PORT=3000

Then run:

    npm run start:dev

---

## 📦 Deployment

| Component | Platform | Auto-Deploy |
|-----------|----------|-------------|
| Frontend | Vercel | Auto on push to `main` |
| Backend | Render (via fork sync) | Auto on fork sync |
| Database | Supabase | N/A |

### To Redeploy

**Frontend:**

    cd depots-frontend
    git push

Vercel auto-deploys on push to `main`.

**Backend:**

Sync your fork with upstream on GitHub. Render auto-deploys.

Or trigger manual deploy from the Render dashboard.

---

## 📝 Key Features (Prototype)

- ✅ Online registration with APC ID upload (PDF/JPG/PNG, max 10MB)
- ✅ BMO Admin approval with role assignment (Student, Faculty, Staff, Guard, BMO User)
- ✅ Audit trail with `approved_by` and `approved_at`
- ✅ Vehicle registration with OR/CR upload
- ✅ BMO User vehicle approval workflow
- ✅ Role-based dashboards and redirects
- ✅ Live slot map display (mock data)
- ✅ Printable logbook UI (backend pending)
- ✅ Digital visitor management (Guard)
- ✅ JWT authentication with role guards

---

## 📝 License

This project is developed for academic purposes at Asia Pacific College (APC).

---

## 📞 Contact

For questions or concerns, contact the LostOnes team:

- John Patrick Cabigan (Project Leader)
- Mark Benedict Ani (Scrum Master)
- Mark Revin Barbon (Member Team)
- Eduard Florence Serna (Member Team)
