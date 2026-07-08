# CoWorkHub — Premium Coworking Space Management Platform

CoWorkHub is a comprehensive, production-ready platform that bridges the gap between coworking space owners and professionals seeking premium workspaces. It allows users to discover, explore, and book desks or meeting rooms instantly, while providing workspace owners with powerful tools to manage inventory, track live occupancy, and analyze revenue.

Built with a **Serverless-ready Backend (Node.js, Express, MongoDB)** and a **Dynamic Multi-Page Application (MPA) Frontend**, the platform is designed to be highly responsive, visually striking, and completely functional out-of-the-box.

---

## 🌟 Core Features

- **Beautiful, Animated UI** — A premium, Apple-inspired aesthetic built with TailwindCSS and GSAP (GreenSock) for smooth, 60fps micro-animations and scroll reveals.
- **Robust Authentication & Security** — JWT-based authentication, bcrypt password hashing, and strict Role-Based Access Control (RBAC). Protected with Helmet security headers and rate limiting.
- **Workspace Discovery & Search** — Users can search and filter premium workspaces by location and specific amenities (Wi-Fi, Whiteboard, Projector, etc.).
- **Real-Time Booking System** — Instantly book hot desks, dedicated desks, and meeting rooms. Features time-clash detection to prevent double-booking.
- **Live Occupancy Tracking** — Integrated **Socket.io** enables real-time visual updates on the frontend the moment a room is booked.
- **Owner Dashboard & Analytics** — Workspace owners have access to a rich dashboard with **Chart.js** data visualizations displaying total spaces, active bookings, and revenue metrics.
- **Membership Plans** — Users can browse and subscribe to premium membership plans seamlessly via an intuitive, integrated checkout flow.
- **Clean Architecture** — Fully functional clean URL routing (`/explore`, `/dashboard`, `/checkout`) served directly via Express, ensuring a seamless MPA experience without needing a complex frontend framework.

## 🛠️ Technology Stack

| Layer     | Technology                                                              |
|-----------|-----------------------------------------------------------------------|
| Frontend  | Vanilla HTML5, JavaScript, TailwindCSS, GSAP, Chart.js                |
| Backend   | Node.js, Express.js, Socket.io                                        |
| Database  | MongoDB with Mongoose ODM                                             |
| Security  | JSON Web Tokens (JWT), bcrypt, express-rate-limit, Helmet             |
| Hosting   | Designed for Vercel (Serverless Backend + Static Frontend)            |

## 📁 Project Structure

```text
coworkhub/
├── backend/
│   ├── src/
│   │   ├── config/       # MongoDB connection & Environment config
│   │   ├── models/       # Mongoose Schemas (User, Workspace, Room, Booking)
│   │   ├── middlewares/  # JWT Auth, RBAC, Error Handling, Request Logging
│   │   ├── controllers/  # Core business logic for APIs
│   │   ├── routes/v1/    # Versioned API route definitions
│   │   ├── sockets/      # Socket.io event emitters for realtime bookings
│   │   └── server.js     # Main Express application entry point
│   └── package.json
└── frontend/
    ├── css/              # Global styles and component-specific CSS
    ├── js/
    │   ├── core/         # Global State Management and UI/Toast helpers
    │   ├── services/     # API integration logic
    │   ├── components/   # Reusable UI scripts (e.g., Navbar)
    │   └── pages/        # Page-specific logic (explore, dashboard, owner)
    ├── pages/            # HTML views mapped to clean URLs
    ├── index.html        # Landing page
    └── vercel.json       # Vercel deployment configuration
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- A MongoDB instance (local or MongoDB Atlas)

### 1. Installation

Clone the repository and install the backend dependencies:

```bash
cd backend
npm install
```

### 2. Environment Configuration

Create a `.env` file in the `backend/` directory (you can copy `.env.example` if available) and add your environment variables:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/coworkhub
JWT_SECRET=your_super_secret_jwt_key
SESSION_SECRET=your_super_secret_session_key
NODE_ENV=development
```

### 3. Run the Application

Start the local development server (this serves both the backend API and the static frontend):

```bash
npm run dev
```

Navigate to **http://localhost:5000** in your browser to experience the platform.

## 📡 API Overview

The RESTful API is versioned under `/api/v1`. The platform includes endpoints for:

- **Auth:** `/api/v1/auth/register`, `/api/v1/auth/login`
- **Workspaces:** `/api/v1/workspaces` (CRUD for owners, Read-only for users)
- **Rooms:** `/api/v1/rooms` (Manage desks and meeting rooms within workspaces)
- **Bookings:** `/api/v1/bookings` (Create and manage reservations)
- **Occupancy:** `/api/v1/occupancy/dashboard` (Retrieve live stats for the owner dashboard)

## ☁️ Deployment

This project is perfectly tailored for deployment on **Vercel**. 

1. Connect your GitHub repository to Vercel.
2. The included `vercel.json` at the root automatically configures Serverless Functions for the `backend/src/server.js` backend, and statically serves the `frontend/` directory.
3. Add your `MONGO_URI` and `JWT_SECRET` to the Vercel Environment Variables settings.
4. Deploy!

---

*Designed and engineered with perfection.*
