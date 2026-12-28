# DRIFT — Architectural Streetwear & Luxury E-Commerce Platform

<p align="center">
  <strong>A full-stack, motion-driven luxury streetwear e-commerce platform built with Next.js 14, React Three Fiber, GSAP, Lenis, Prisma, PostgreSQL, and MongoDB.</strong>
</p>

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Directory Structure](#project-directory-structure)
- [Local Setup (Windows & Linux/macOS)](#local-setup-windows--linuxmacos)
- [Environment Variables](#environment-variables)
- [API & Database Overview](#api--database-overview)
- [Security & Authentication](#security--authentication)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Docker & Deployment](#docker--deployment)

---

## Overview

**DRIFT** is a full-stack luxury fashion e-commerce platform combining an editorial 3D/motion storefront with an enterprise-grade customer portal, checkout, returns/refunds, loyalty, communication, and administration suite (38 frontend pages, 64 REST API endpoints).

### Key Capabilities

- **Editorial Storefront (`/`, `/shop`, `/product/[slug]`)**: GSAP + Lenis smooth scrolling, Three.js / React Three Fiber 3D product viewer, advanced multi-facet product filtering, product comparison (`/compare`), and cross-sell/upsell recommendations.
- **Customer Portal (`/my/*`)**: Dashboard overview, Buy Again / Reorder, invoice & quotation PDF downloads, multi-store shared account, address validation (including India PIN/GST & international), security/session management, eWallet & loyalty points, gift cards, and support tickets.
- **Checkout & Fulfillment (`/checkout`)**: Configurable guest checkout policies, delivery date capacity selection, store pickup points, custom checkout fields, Pay on Invoice eligibility, MOQ enforcement, server-authoritative shipping & tax (India CGST/SGST/IGST & international), and 5-stage order tracking.
- **Returns, Refunds & Reconciliation**: Item-level return requests, configurable return reasons, server-side eligibility rules, reverse logistics labels, and idempotent Razorpay/Stripe webhook reconciliation.
- **Admin Command Center (`/admin`)**: Multi-website management, warehouse/inventory controls, sales & abandoned-cart analytics, structured JSON website builder, bulk CSV product export, and visitor/UTM monitoring.

---

## Technology Stack

| Category | Technology | Actual Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js (App Router), React | 14.2.35, 18.x | SSR/CSR routing, pages, and API routes |
| **Styling & Icons** | Tailwind CSS, Lucide React | 3.4.1, 1.96.0 | Responsive luxury UI and iconography |
| **3D & Motion** | Three.js, React Three Fiber, Drei, GSAP, Lenis | 0.188.0, 8.18.0, 9.122.0, 3.15.1, 1.3.32 | 3D product scenes and smooth scroll animations |
| **Database & ORM** | PostgreSQL + Prisma, MongoDB + Mongoose, JSON Store | Prisma 6.19.3, Mongoose 9.13.6 | Transactional records, flexible content, and local seed store |
| **Authentication** | Node `crypto` (`scrypt` + HMAC-SHA256) | Built-in | `httpOnly` signed session cookies (`cw_session`) and RBAC |
| **Testing** | Playwright, ESLint | `@playwright/test`, `eslint` 8.x | E2E browser testing and static lint checks |

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser (Next.js 14 + React 18)"] -->|"HTTPS / REST"| API["Next.js API Routes (64 endpoints)"]
  API -->|"RBAC & Auth"| Auth["HMAC-SHA256 Session + scrypt"]
  API -->|"Business Logic"| Services["backend/src/services/"]
  Services -->|"Transactional"| PG["PostgreSQL (Prisma 6.19)"]
  Services -->|"Content / Logs"| Mongo["MongoDB (Mongoose 9)"]
  Services -->|"Seed / Local Store"| JSON["database/db.json"]
```

---

## Project Directory Structure

```text
ecomerce/
├── frontend/                   # Next.js 14 App Router application
│   ├── prisma/schema.prisma    # PostgreSQL Prisma schema
│   ├── public/                 # Static assets and product imagery
│   └── src/
│       ├── app/                # 38 frontend pages & 64 API routes (/api/*)
│       ├── components/         # Storefront, 3D, account, and admin UI components
│       ├── context/            # StorefrontContext (cart, compare, auth state)
│       └── lib/                # Client API helpers and Lenis setup
├── backend/
│   └── src/
│       ├── lib/                # auth.js, rbac.js, prisma.js, mongodb.js, payments.js, db.js
│       ├── middleware/         # api-handler.js (centralized error handling)
│       ├── models/             # Mongoose models
│       ├── repositories/       # Data access repositories
│       ├── services/           # pricing, portal, discovery, checkout, returns, loyalty, comm, admin
│       └── validators/         # Input validators
├── database/                   # Local JSON persistence (db.json)
├── audit-reports/              # Route inventories and optimization/audit reports
├── docs/                       # Supporting architecture and Odoo mapping docs
├── tests/                      # Playwright E2E and DB verification scripts
├── docker-compose.yml          # Container orchestration
└── playwright.config.js        # Playwright configuration
```

---

## Local Setup (Windows & Linux/macOS)

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 14+ (and optionally MongoDB)

### 1. Clone & Install
```bash
git clone https://github.com/korikanasaipraneeth-svg/drift.git
cd drift
npm install
cd frontend && npm install
```

### 2. Configure Environment
**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
Copy-Item .env.example frontend\.env
```
**Linux / macOS:**
```bash
cp .env.example .env
cp .env.example frontend/.env
```
Update `DATABASE_URL` and `SESSION_SECRET` in `.env` / `frontend/.env`.

### 3. Push Database Schema & Start
```bash
cd frontend
npx prisma db push
npx prisma generate
npm run dev
```
Open `http://localhost:3000`.

---

## Environment Variables

| Variable | Purpose | Required | Example |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Runtime environment | Yes | `development` |
| `SESSION_SECRET` | HMAC-SHA256 session signing key (32+ chars) | Yes | `change-me-to-a-secure-random-secret` |
| `DATABASE_URL` | PostgreSQL connection string for Prisma | Yes | `postgresql://postgres:postgres@localhost:5432/drift_ecommerce?schema=public` |
| `MONGODB_URI` | MongoDB connection string for Mongoose | Optional | `mongodb://localhost:27017/drift_ecommerce` |
| `RAZORPAY_KEY_ID` | Razorpay API key ID | Optional | `rzp_test_...` |
| `RAZORPAY_KEY_SECRET` | Razorpay API secret | Optional | `...` |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signature secret | Optional | `...` |
| `STRIPE_SECRET_KEY` | Stripe secret key | Optional | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | Optional | `whsec_...` |

---

## API & Database Overview

- **64 REST API routes** under `frontend/src/app/api/`, including `/api/health`, `/api/auth/*`, `/api/shop/*`, `/api/cart/*`, `/api/checkout/*`, `/api/my/*`, `/api/admin/*`, `/api/payments/*`, `/api/pricing/resolve`, `/api/compare`, `/api/chat`, and `/api/analytics/track`.
- **PostgreSQL + Prisma** (`frontend/prisma/schema.prisma`) defines `User`, `Role`, `Permission`, `CustomerProfile`, `CustomerAddress`, `Product`, `ProductVariant`, `Warehouse`, `InventoryItem`, `Order`, `Payment`, `Shipment`, `Coupon`, `ReturnRequest`, `Refund`, `Store`, `Pricelist`, `CustomerInvitation`, `CustomerSession`, `SecurityAuditLog`, and `WebsiteSetting`.

---

## Security & Authentication

- Passwords hashed with per-user random salt using `crypto.scrypt` and verified with `crypto.timingSafeEqual`.
- Sessions stored in `httpOnly`, `SameSite=Lax` cookies (`cw_session`) signed with HMAC-SHA256.
- Server-side RBAC (`requireAuth`, `requirePermission`) enforced on all `/api/my/*` and `/api/admin/*` routes.
- Security headers (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) configured in `frontend/next.config.mjs`.

---

## Testing & Quality Assurance

```bash
# Lint frontend
cd frontend && npm run lint

# Production build
cd frontend && npm run build

# Playwright E2E tests (from repo root)
npx playwright test --reporter=list
```

---

## Docker & Deployment

```bash
docker compose up -d --build
```
See `docker-compose.yml` and `Dockerfile` for container service definitions.
