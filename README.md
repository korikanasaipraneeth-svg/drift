# DRIFT — Architectural Streetwear & Luxury E-Commerce Platform

<p align="center">
  <strong>A full-stack, motion-driven luxury streetwear e-commerce platform built with Next.js 14, React Three Fiber, GSAP, Lenis, Prisma, and MongoDB.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/Three.js-0.188-000000?style=for-the-badge&logo=three.js" alt="Three.js" />
  <img src="https://img.shields.io/badge/GSAP-3.15-88CE02?style=for-the-badge&logo=greensock&logoColor=black" alt="GSAP" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Prisma-6.19-2D3748?style=for-the-badge&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
</p>

---

## Visual Showcase

| Architectural Crossbody | Bias Satin Dress | Drift Runner Sneaker | Chaotic Zip Hoodie |
| :---: | :---: | :---: | :---: |
| <img src="frontend/public/assets/products/accessories/architectural-crossbody-front.png" width="180" alt="Architectural Crossbody" /> | <img src="frontend/public/assets/products/dresses/bias-satin-dress-front.png" width="180" alt="Bias Satin Dress" /> | <img src="frontend/public/assets/products/accessories/drift-runner-sneaker-front.png" width="180" alt="Drift Runner Sneaker" /> | <img src="frontend/public/assets/products/hoodies/chaotic-zip-hoodie-back.png" width="180" alt="Chaotic Zip Hoodie" /> |

---

## Complete Application Overview

**DRIFT** is a modern, full-stack e-commerce platform designed for architectural streetwear and contemporary luxury fashion. It combines an editorial, high-craft storefront with real-time 3D/motion interactions, a dedicated customer portal, and a comprehensive administrative command center.

### Core Experiences

1. **Editorial Storefront (`/`)**
   - **Cinematic Motion & Smooth Scroll**: Powered by **GSAP** (`ScrollTrigger`) and **Lenis** for 60 FPS scroll-driven reveals, word-by-word text masks, and fluid section transitions.
   - **3D WebGL Integration**: Built with **Three.js**, **@react-three/fiber**, and **@react-three/drei** for interactive product and spatial presentation.
   - **Curated Product Catalog**: Multi-angle product photography (`front`, `back`, `side`, `detail`) across categories including *Accessories*, *Dresses*, *Hoodies*, and *Footwear*.
   - **Newsletter & Engagement**: Integrated newsletter subscription endpoint (`/api/newsletter`) with validation.

2. **Authentication & Role-Based Access (`/sign-in`, `/sign-up`, `/role`)**
   - Secure user registration, login, session verification (`/api/auth/me`), and logout (`/api/auth/logout`).
   - Role-based routing separating **Customer** and **Admin** workflows.

3. **Customer Portal (`/customer`, `/dashboard`)**
   - Personalized customer dashboard powered by `/api/customer/portal`.
   - Order tracking, profile management, and seamless shopping experience.

4. **Admin Command Center (`/admin`)**
   - Full operational suite backed by dedicated REST API routes:
     - **Overview (`/api/admin/overview`)**: Real-time store metrics and KPIs.
     - **Products & Categories (`/api/admin/products`, `/api/admin/categories`)**: Full catalog management.
     - **Inventory (`/api/admin/inventory`)**: Stock level tracking and updates.
     - **Orders & Returns (`/api/admin/orders`, `/api/admin/returns`)**: Order fulfillment and return processing.
     - **Coupons (`/api/admin/coupons`)**: Promotional code management.
     - **Entities & Website Config (`/api/admin/entities`, `/api/admin/website`)**: Storefront content and entity administration.

---

## Architecture & Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 14 (App Router) | Server/Client rendering, routing, and API routes |
| **UI & Styling** | React 18, Tailwind CSS 3.4, Lucide React | Responsive component architecture and utility styling |
| **3D & WebGL** | Three.js, React Three Fiber, Drei | Interactive 3D scenes and product visualization |
| **Animation** | GSAP 3.15, Lenis 1.3 | Scroll-triggered animations and smooth inertia scrolling |
| **Database & ORM** | Prisma 6.19, Mongoose 9.13, JSON Store (`database/db.json`) | Dual-database persistence and schema management |
| **Testing** | Node.js Verification Scripts (`tests/dual-db-verify.mjs`) | Dual-database integrity and API health verification |

---

## Project Structure

```text
ecomerce/
├── frontend/                   # Next.js 14 App Router application
│   ├── public/
│   │   └── assets/products/    # High-resolution multi-angle product imagery
│   └── src/
│       └── app/
│           ├── admin/          # Admin dashboard pages
│           ├── api/            # REST API routes (auth, admin, customer, health, newsletter)
│           ├── customer/       # Customer portal
│           ├── dashboard/      # User dashboard
│           ├── sign-in/        # Authentication pages
│           ├── sign-up/
│           ├── layout.jsx      # Root layout & font configuration
│           └── page.jsx        # Editorial storefront landing page
├── backend/                    # Backend services, migrations, and backups
├── database/                   # Local JSON database (db.json)
├── docs/                       # Architecture, API, audit, and setup documentation
├── tests/                      # Integration & dual-DB verification scripts
├── .env.example                # Environment variable template
└── package.json                # Root workspace scripts
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 18.x`
- **npm** `>= 9.x`
- **MongoDB** / **Prisma-compatible database** (configured via `.env`)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/korikanasaipraneeth-svg/drift.git
   cd drift
   ```

2. **Install dependencies**
   ```bash
   npm install
   npm --prefix frontend install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `frontend/.env` and fill in your database connection strings and secrets:
   ```bash
   cp .env.example frontend/.env
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm run start
```

---

## Verification & Testing

- **Health Check**: `GET /api/health`
- **Dual-Database Verification**:
  ```bash
  node tests/dual-db-verify.mjs
  ```

---

## License

This project is private and proprietary. All rights reserved.
