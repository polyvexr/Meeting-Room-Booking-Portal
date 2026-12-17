# Project: Meeting Room Booking Portal

Act as a full-stack MERN developer. Build a functional Meeting Room Booking Portal using a minimal and beginner-friendly architecture.

## 1. Main Objective

Create a web application where:
- Employees can browse and book meeting rooms.
- Facilities Managers can monitor bookings for their assigned buildings.
- Admins can manage buildings, floors, rooms, and all bookings.

All data must be stored in MongoDB and persist after server restarts.

## 2. Technology Restrictions

Use only:
- React with Vite
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JWT authentication
- bcrypt for password hashing
- Axios
- React Router
- Plain CSS

Do not introduce additional libraries unless absolutely necessary.

Keep the architecture simple. Avoid unnecessary abstractions, design patterns, complex middleware structures, and overengineering.

## 3. User Roles

### Employee
- Register using name, company email, employee ID, department, and password.
- Log in and log out.
- Browse available buildings and rooms.
- Filter rooms by building, floor, capacity, and facilities.
- Select a date and view available time slots.
- Book a meeting room.
- View personal bookings under Upcoming and Past.
- Cancel bookings.
- Reschedule bookings if practical.

### Facilities Manager
- Log in using an account created by the Admin.
- View bookings for their assigned building.
- View today's and upcoming bookings.
- See organizer name, room, meeting title, and attendee count.

### Admin
- Log in using a seeded admin account.
- Create, edit, and deactivate buildings.
- Manage floors.
- Create and manage meeting rooms.
- Set room capacity and facilities.
- Configure office hours and slot duration.
- View all bookings.
- Filter bookings by date, building, room, and status.

## 4. Core Business Rules

Implement the following rules:

1. Default booking slot duration is 30 minutes.
2. A meeting can occupy up to four consecutive slots.
3. Employees can book from the next available slot up to 30 days ahead.
4. Past dates and invalid booking times must be rejected by the backend.
5. Attendee count cannot exceed room capacity.
6. A room cannot have overlapping active bookings.
7. An employee can have only one active booking per room per day.
8. Cancelled bookings must release their time slots.
9. Deactivated buildings and rooms must not appear in room searches.
10. Historical bookings must remain accessible.

The backend must validate all booking operations. Do not depend exclusively on frontend validation.

Prevent overlapping bookings using appropriate database-level constraints or atomic booking logic. Handle simultaneous booking requests safely.

## 5. Database Models

Use Mongoose schemas for the following collections.

### User
- name
- email (unique)
- employeeId
- department
- password
- role (EMPLOYEE, FACILITIES_MANAGER, ADMIN)
- building (required for Facilities Manager)

### Building
- name
- address
- isActive

### Floor
- building
- floorNumber
- isActive

### Room
- name
- building
- floor
- capacity
- facilities (projector, videoCall, whiteboard)
- openingTime
- closingTime
- slotDuration
- isActive

### Booking
- referenceNumber
- employee
- room
- meetingTitle
- attendeeCount
- date
- startTime
- endTime
- status (BOOKED, CANCELLED)
- createdAt

Keep relationships simple using MongoDB ObjectId references.

## 6. Authentication and Authorization

Implement:
- Employee registration.
- Login for all three roles.
- JWT-based authentication.
- Password hashing with bcrypt.
- Logout by clearing the authentication token.
- Protected frontend routes.
- Backend role-based authorization.

Users must only access functionality permitted by their roles.

Do not store passwords in plain text.

## 7. Main Application Pages

### Public
- Login
- Employee Registration

### Employee Dashboard
- Overview of upcoming bookings.
- Browse Rooms.
- Room Details.
- Available Time Slots.
- Book Meeting.
- My Bookings.
- Booking Details.

### Facilities Manager Dashboard
- Today's Bookings.
- Upcoming Bookings.
- Building information.

### Admin Dashboard
- Overview.
- Manage Buildings.
- Manage Floors.
- Manage Rooms.
- All Bookings.
- Create Facilities Manager.

Keep the dashboards simple and role-specific.

## 8. Backend API Structure

Use REST APIs.

Authentication:
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me

Buildings:
- GET /api/buildings
- POST /api/buildings
- PUT /api/buildings/:id
- PATCH /api/buildings/:id/deactivate

Floors:
- GET /api/floors
- POST /api/floors
- PUT /api/floors/:id

Rooms:
- GET /api/rooms
- GET /api/rooms/:id
- POST /api/rooms
- PUT /api/rooms/:id
- PATCH /api/rooms/:id/deactivate

Bookings:
- GET /api/bookings
- GET /api/bookings/:id
- GET /api/bookings/available-slots
- POST /api/bookings
- PATCH /api/bookings/:id/cancel
- PATCH /api/bookings/:id/reschedule

Use the appropriate HTTP status codes and return meaningful error messages.

## 9. Frontend Design

Create a clean, minimal, professional meeting room booking interface.

Design guidelines:
- White or light grey background.
- Dark text.
- Subtle borders.
- Simple cards and tables.
- Consistent spacing.
- Minimal accent color.
- Clear buttons and forms.
- Responsive layout.

Avoid:
- Excessive animations.
- Glassmorphism.
- Heavy gradients.
- Unnecessary decorative elements.
- Complicated dashboard visualizations.

Prioritize usability over visual complexity.

## 10. Project Structure

Use a simple folder structure.

Backend:

server/
- config/
- controllers/
- middleware/
- models/
- routes/
- scripts/
- server.js
- .env

Frontend:

client/
- src/
  - components/
  - pages/
  - context/
  - services/
  - App.jsx
  - main.jsx
  - styles.css

Keep business logic in controllers and API endpoints in route files.

Do not create unnecessary files or folders.

## 11. Seed Data

Create a seed script that generates:
- 1 Admin account.
- 2 Buildings.
- 8 Meeting Rooms.
- 2 Facilities Manager accounts.

Provide sample login credentials in the README.

Do not allow public users to register as Admin or Facilities Manager.

## 12. Development Approach

Build the application incrementally.

### Phase 1: Project Setup
- Initialize React and Express.
- Connect MongoDB.
- Configure environment variables.
- Verify frontend and backend communication.

### Phase 2: Authentication
- Create registration and login.
- Implement JWT authentication.
- Implement role-based access.

### Phase 3: Admin Management
- Manage buildings.
- Manage floors.
- Manage rooms.
- Create Facilities Manager accounts.

### Phase 4: Room Discovery
- Display buildings and rooms.
- Implement room filters.
- Display room information.

### Phase 5: Booking System
- Generate available time slots.
- Implement room booking.
- Prevent overlapping bookings.
- Implement cancellation.
- Display personal bookings.

### Phase 6: Role Dashboards
- Employee dashboard.
- Facilities Manager dashboard.
- Admin dashboard.

### Phase 7: Finalization
- Validate all inputs.
- Handle API errors.
- Test all user roles.
- Create README.
- Add seed script.
- Add .env.example.

## 13. Important Development Rules

1. Do not build the entire application in one step.
2. Complete one phase before moving to the next.
3. Explain important implementation decisions briefly.
4. Write readable, beginner-friendly code.
5. Do not introduce unnecessary packages.
6. Do not implement features outside the BRD without approval.
7. Do not use mock data as a replacement for database operations.
8. Ensure all important operations work through actual backend APIs.
9. Verify each feature before proceeding.
10. Maintain a simple and consistent coding style.

