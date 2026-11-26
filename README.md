# Athenaeum — Smart Library Management System (MERN)

A full-stack, responsive Library Management System built with **MongoDB Atlas / Mongoose, Express.js, React (Vite + Tailwind CSS), and Node.js**, featuring JWT role-based authentication (**Admin**, **Librarian**, **Student / Member**), book circulation, reservation queues, automated overdue fine calculation, Recharts analytics, cover image uploads, and CSV report exports.

---

## Project Structure

```text
smart-library-management-system/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/ (User, Member, Book, Transaction, Reservation, Fine, Setting)
│   ├── routes/
│   ├── uploads/covers/
│   ├── utils/ (seeder.js, overdueHelper.js, AppError.js, asyncHandler.js)
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/ (19 complete pages)
│   │   ├── services/api.js
│   │   ├── utils/formatters.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Demo Credentials (After Seeding)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@athenaeum.edu` | `Password@123` |
| **Librarian** | `librarian@athenaeum.edu` | `Password@123` |
| **Student / Member** | `aarav.sharma@athenaeum.edu` | `Password@123` |

---

## Local Installation & Running

### 1. Backend Setup
```bash
cd backend
npm install
# Update backend/.env with your MongoDB Atlas URI (or local MongoDB URI)
npm run seed
npm run dev
```
The API runs on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The React app runs on `http://localhost:5173`.

---

## Deploying Frontend & Backend Separately

### Backend Deployment (Render / Railway / Fly.io)
1. Push `backend/` (or the monorepo) to GitHub.
2. Create a **Web Service** pointing to root directory `backend`.
3. Build command: `npm install`
4. Start command: `npm start`
5. Set environment variables:
   - `MONGODB_URI`: Your MongoDB Atlas SRV connection string (`mongodb+srv://...`)
   - `JWT_SECRET`: Strong random secret string
   - `JWT_EXPIRES_IN`: `7d`
   - `CLIENT_URL`: Your deployed frontend URL (e.g. `https://athenaeum-library.vercel.app`)
   - `NODE_ENV`: `production`
6. Note: For persistent cover image uploads in ephemeral cloud containers, mount a persistent disk at `/uploads` or store external image URLs.

### Frontend Deployment (Vercel / Netlify)
1. Create a new project pointing to root directory `frontend`.
2. Build command: `npm run build`
3. Output directory: `dist`
4. Set environment variable:
   - `VITE_API_URL`: Your deployed backend API base URL (e.g. `https://athenaeum-api.onrender.com/api`)
5. For SPA routing (`react-router-dom`), configure a rewrite rule redirecting all routes to `/index.html` (on Vercel add `rewrites`, on Netlify add `_redirects` with `/* /index.html 200`).
