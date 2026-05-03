# 🏡 NestQuest – Property Rental Booking System

A full-stack property rental platform built with the **MERN stack** (MongoDB, Express.js, React, Node.js). Features JWT authentication, role-based access control, Cloudinary image uploads, real-time booking workflows, and reviews.

---

## ✨ Features

- **Role-based auth** – Owner & Tenant roles with JWT (stored in localStorage + HTTP-only cookie)
- **Property CRUD** – Owners can create, edit, delete listings with Cloudinary image upload
- **Search & Filter** – Filter by location, price range, type, availability with pagination
- **Booking Workflow** – Tenants send requests; owners approve/reject with status tracking
- **Reviews & Ratings** – Tenants with approved bookings can write one review per property
- **Docker ready** – Single `docker-compose up` to run everything locally
- **Deploy ready** – Render (backend) + Vercel (frontend) + MongoDB Atlas

---

## 🛠 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, Tailwind CSS, React Router v6, Axios |
| Backend | Node.js, Express.js, Mongoose, JWT, bcryptjs |
| Database | MongoDB (local via Docker or Atlas) |
| Storage | Cloudinary (image uploads via Multer) |
| Validation | express-validator |
| Security | helmet, express-rate-limit, cors, bcryptjs |
| DevOps | Docker, docker-compose, Nginx |
| Deploy | Render (API), Vercel (SPA), MongoDB Atlas |

---

## 📁 Project Structure

```
rental-system/
├── backend/
│   ├── config/          # Cloudinary setup
│   ├── controllers/     # Business logic (auth, properties, bookings, reviews, upload)
│   ├── middleware/       # auth.js, errorHandler.js, validation.js
│   ├── models/          # User, Property, Booking, Review
│   ├── routes/          # auth, properties, bookings, reviews, upload
│   ├── utils/           # jwt.js
│   ├── server.js
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/  # Navbar, PropertyCard, StarRating, ImageUpload, etc.
│   │   ├── context/     # AuthContext (global state)
│   │   ├── pages/       # Home, Login, Signup, PropertyDetail, Dashboards, etc.
│   │   └── utils/       # api.js (Axios instance)
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   ├── nginx.conf
│   ├── vercel.json
│   └── .env.example
├── docker-compose.yml
├── docker-compose.prod.yml
├── render.yaml
└── Procfile
```

---

## 🚀 Quick Start

### Option 1: Docker (Recommended — zero setup)

**Prerequisites:** Docker & Docker Compose installed.

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd rental-system

# 2. Create backend .env (copy example and fill values)
cp backend/.env.example backend/.env
# Edit backend/.env — fill CLOUDINARY_* and JWT_SECRET at minimum

# 3. Start all services
docker-compose up --build

# App is running at:
#   Frontend → http://localhost:5173
#   Backend  → http://localhost:5000
#   MongoDB  → mongodb://localhost:27017
```

To stop: `docker-compose down`  
To stop and remove volumes: `docker-compose down -v`

---

### Option 2: Without Docker (manual)

**Prerequisites:** Node.js 18+, MongoDB running locally or Atlas URI

```bash
# --- Backend ---
cd backend
cp .env.example .env        # fill in your values
npm install
npm run dev                 # runs on http://localhost:5000

# --- Frontend (new terminal) ---
cd frontend
cp .env.example .env        # set VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # runs on http://localhost:5173
```

---

## 🔐 Environment Variables

### backend/.env

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/rental_db
JWT_SECRET=change_this_to_a_random_32_char_string
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### frontend/.env

```env
VITE_API_URL=http://localhost:5000
```

---

## ☁️ Deployment Guide

### 1. MongoDB Atlas (Free Tier)

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free cluster (M0)
3. Under **Network Access** → Add IP `0.0.0.0/0` (allow all, or your server IP)
4. Under **Database Access** → Create a user with read/write
5. Click **Connect → Drivers** → Copy your connection string  
   Example: `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/rental_db?retryWrites=true&w=majority`
6. Save this as `MONGO_URI` in your backend env

---

### 2. Cloudinary Setup

1. Go to [cloudinary.com](https://cloudinary.com) and create a free account
2. From your Dashboard, copy:
   - `Cloud Name`
   - `API Key`
   - `API Secret`
3. Add them to your backend `.env`

---

### 3. Backend → Render

```bash
# Option A: Using render.yaml (auto deploy)
# Push your repo to GitHub, then in Render:
# New → Blueprint → connect your repo → Render reads render.yaml automatically

# Option B: Manual
# 1. Go to render.com → New Web Service
# 2. Connect GitHub repo
# 3. Settings:
#    Root Directory: backend
#    Build Command:  npm install
#    Start Command:  node server.js
#    Node Version:   18
# 4. Add all environment variables from backend/.env
# 5. Click Deploy
```

Your backend URL will be like: `https://nestquest-backend.onrender.com`

---

### 4. Frontend → Vercel

```bash
# Option A: Vercel CLI
npm install -g vercel
cd frontend
vercel

# Option B: Vercel Dashboard
# 1. Go to vercel.com → New Project
# 2. Import your GitHub repo
# 3. Set Root Directory: frontend
# 4. Framework Preset: Vite
# 5. Add environment variable:
#    VITE_API_URL = https://nestquest-backend.onrender.com
# 6. Deploy
```

Your frontend URL will be like: `https://nestquest.vercel.app`

**After deploying frontend:**  
Go back to your Render backend → Environment Variables → update `CLIENT_URL` to your Vercel URL.

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/signup` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login, returns JWT |
| POST | `/api/auth/logout` | Private | Clear auth cookie |
| GET | `/api/auth/me` | Private | Get current user |
| PUT | `/api/auth/me` | Private | Update profile |

### Properties
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/properties` | Public | List + filter + paginate |
| GET | `/api/properties/:id` | Public | Single property |
| GET | `/api/properties/my-properties` | Owner | Owner's listings |
| POST | `/api/properties` | Owner | Create property |
| PUT | `/api/properties/:id` | Owner | Update own property |
| DELETE | `/api/properties/:id` | Owner | Delete own property |

**Query params for GET /api/properties:**
- `page` (default: 1), `limit` (default: 9, max: 50)
- `location` (substring, case-insensitive)
- `minRent`, `maxRent`
- `propertyType` (apartment|house|villa|studio|commercial)
- `availability` (true|false)
- `sort` (default: `-createdAt`)

### Bookings
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/bookings` | Tenant | Send booking request |
| GET | `/api/bookings/my-bookings` | Tenant | Tenant's bookings |
| GET | `/api/bookings/owner-requests` | Owner | Incoming requests |
| GET | `/api/bookings/:id` | Owner/Tenant | Single booking |
| PATCH | `/api/bookings/:id/status` | Owner | Approve/reject |
| DELETE | `/api/bookings/:id` | Tenant | Cancel pending |

### Reviews
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/reviews/property/:id` | Public | Property reviews |
| POST | `/api/reviews/property/:id` | Tenant | Write review (approved booking required) |
| GET | `/api/reviews/can-review/:id` | Tenant | Check eligibility |
| DELETE | `/api/reviews/:id` | Tenant | Delete own review |

### Upload
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/upload` | Private | Upload single image |
| POST | `/api/upload/multiple` | Private | Upload up to 5 images |
| DELETE | `/api/upload/:publicId` | Private | Delete from Cloudinary |

---

## 🔑 JWT Strategy

- Token generated on login/signup, signed with `JWT_SECRET`
- Sent as: (a) HTTP-only cookie `token` AND (b) in response body
- Frontend stores token in `localStorage` and sends via `Authorization: Bearer <token>` header
- This dual approach supports both cookie-based and header-based auth

---

## 🛡 Security Features

- Passwords hashed with bcryptjs (salt rounds: 12)
- JWT expiry configurable (default: 7 days)
- Rate limiting: 100 requests per 15 minutes per IP
- Helmet for HTTP security headers
- CORS restricted to `CLIENT_URL`
- Input validation with express-validator on all routes
- Mongoose sanitization via strict schema validation
- Role-based middleware on all protected routes
- Owner can only edit/delete their own properties
- Tenant can only review if they have an approved booking

---

## 📦 Docker Services

| Service | Port | Description |
|---------|------|-------------|
| `mongodb` | 27017 | MongoDB 7.0 with persistent volume |
| `backend` | 5000 | Express API with nodemon hot reload |
| `frontend` | 5173 | Vite dev server with HMR |

Production: `docker-compose -f docker-compose.prod.yml up --build`  
(Frontend served by Nginx on port 80, API proxied at `/api/`)

---

## 🤝 Contributing

1. Fork the repo
2. Create a branch: `git checkout -b feature/my-feature`
3. Commit: `git commit -m 'Add feature'`
4. Push: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

MIT
