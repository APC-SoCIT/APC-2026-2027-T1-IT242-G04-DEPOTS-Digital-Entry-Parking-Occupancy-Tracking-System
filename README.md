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
| Communication | REST API |
| Hosting (Prototype) | Vercel |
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

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Git

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-org/APC-2026-2027-T1-IT242-G04-DEPOTS.git

# 2. Go into the frontend folder
cd depots-frontend

# 3. Install dependencies
npm install

# 4. Run the development server
npm run dev
