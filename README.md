# Kids Workshop Hub

A responsive React + TypeScript workshop booking application with real-time seat tracking, atomic transaction-based last-seat protection, duplicate phone blocking, and a Firebase-authenticated Admin Dashboard.

## Features
- **Public Workshop View:** Live seat counts, age-group badges, and `Last 1 seat!` / `Sold Out` indicators.
- **Race-Condition Safety:** Uses Firestore `runTransaction` to atomically check and decrement `seatsLeft` so concurrent bookings cannot overbook a workshop.
- **Duplicate Phone Protection:** Blocks the same 10-digit mobile number from booking the same workshop more than once.
- **Admin Dashboard:** Protected by Firebase Auth (Email/Password) to view all registrations sorted by newest first.

## Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, `lucide-react`
- **Backend / Database:** Firebase Cloud Firestore, Firebase Authentication

## Local Setup
1. Clone the repository:
   ```bash
   git clone [https://github.com/boomish2005/workshop-booking.git](https://github.com/boomish2005/workshop-booking.git)
   cd workshop-booking