# NER Logistics Network — Smart Logistics & Accessibility Intelligence Platform

Full-stack web application built for India's **North Eastern Region (NER)** covering all **8 states** (Assam, Arunachal Pradesh, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim, Tripura), role-based portals, interactive GIS mapping, route optimization, fleet tracking, warehouse management, emergency response, and live **MongoDB Atlas** persistence.

## Folder Structure

```text
├── frontend/     # React 18 + Vite web application
├── backend/      # Node.js + Express + Mongoose (MongoDB Atlas) REST API
├── scripts/      # Concurrent dev server runner
└── package.json  # Root scripts
```

## Quick Start

1. Configure backend environment variables:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Fill in your `MONGODB_URI`, `MONGODB_DB_NAME`, and `JWT_SECRET` inside `backend/.env`. *(Never commit `.env` files!)*

2. Install dependencies (if not already installed):
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```

3. Run both frontend and backend together:
   ```bash
   npm run dev
   ```
   - **Frontend:** http://localhost:5174
   - **Backend API & DB Health:** http://localhost:5001/api/health

## Role-Protected Portals

| Portal | Route | Allowed Roles |
| :--- | :--- | :--- |
| Super Admin | `/admin` · `/super-admin/dashboard` | `admin` only |
| Central Admin | `/central/dashboard` · `/gov` | `admin`, `gov_authority` |
| State Admin | `/state/dashboard` | `admin`, `gov_authority` |
| District Admin | `/district/dashboard` | `admin`, `gov_authority`, `emergency_team` |
| Operations Desk | `/dashboard` · `/logistics/dashboard` | All roles |
| GIS Route Studio | `/map` · `/routes` | All roles |
| Interactive Lab | `/interactive` | All roles |

> **Advisory Note:** Landslide and flood risk estimates are planning indicators, not confirmed closure orders. Always confirm active road conditions with local district offices.
