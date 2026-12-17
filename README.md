# Meeting Room Booking Portal

A full-stack MERN application for booking and managing meeting rooms across company buildings, with role-based access for **Employees**, **Facilities Managers**, and **Admins**.

## Features

- **Employee**: Self-register, browse active rooms, filter by building/floor/capacity/facilities, view real-time available time slots (up to 30 days ahead, 1–4 consecutive slots), book meetings, view Upcoming and Past bookings, cancel, and reschedule.
- **Facilities Manager**: Log in with an Admin-created account to view today's and upcoming bookings for their assigned building, including organizer details, room, meeting title, and attendee count.
- **Admin**: Manage buildings, floors, and meeting rooms (capacity, facilities, office hours, slot duration, deactivation), create Facilities Manager accounts, and view/filter all bookings across the organization.

## Tech Stack

- **Frontend**: React, Vite, React Router, Axios, Plain CSS
- **Backend**: Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcrypt`
- **Database**: MongoDB Atlas

## Project Structure

```text
server/
  config/         # MongoDB connection
  controllers/    # Auth, user, building, floor, room, booking business logic
  middleware/     # JWT verification and role authorization
  models/         # Mongoose schemas (User, Building, Floor, Room, Booking)
  routes/         # Express REST endpoints
  scripts/        # Database seed script
  server.js       # Express entry point
  .env.example    # Environment variable template

client/
  src/
    components/   # Navbar, ProtectedRoute, SlotSelector
    context/      # AuthContext
    pages/        # Public, Employee, Facilities Manager, and Admin pages
    services/     # Axios API client
    App.jsx       # Route definitions
    main.jsx      # React entry point
    styles.css    # Plain CSS styling
```

## Setup Instructions

### 1. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and set your MongoDB Atlas URI and JWT secret:

```bash
cp server/.env.example server/.env
```

`server/.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/meeting_room_portal?retryWrites=true&w=majority
JWT_SECRET=your_secure_random_secret
CLIENT_URL=http://localhost:5173
```

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed Initial Data

Run the seed script from `server/` to create 1 Admin, 2 Buildings, 4 Floors, 8 Meeting Rooms, and 2 Facilities Managers:

```bash
cd server && npm run seed
```

### 4. Run the Application

Start the backend API server (port `5000`):
```bash
cd server && npm run dev
```

Start the frontend Vite dev server (port `5173`):
```bash
cd client && npm run dev
```

Open `http://localhost:5173` in your browser.

## Deploying to Vercel (Multi-Service Project)

This repository uses Vercel Services ([vercel.json](vercel.json)) to deploy `client` (Vite SPA) and `server` (Express API) together under a single Vercel project and domain, with [client/vercel.json](client/vercel.json) handling SPA fallback rewrites so reloading nested routes does not return `404`.

1. Import the repository into Vercel (keep the Root Directory as `.`).
2. Add the following Environment Variables in Vercel Project Settings:
   - `MONGO_URI` — your MongoDB Atlas connection string
   - `JWT_SECRET` — a strong random secret for signing JWT tokens
3. Deploy (or test locally with `vercel dev`). Public `/api/*` requests route to the `server` service, and all other routes route to the `client` service.

## Sample Login Credentials (Seeded)

| Role | Email | Password | Assigned Building |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@company.com` | `Password123!` | All |
| **Facilities Manager** | `fm.north@company.com` | `Password123!` | North Tower |
| **Facilities Manager** | `fm.south@company.com` | `Password123!` | South Campus |

Employees can register directly on `/register`.
