# 🏡 NestQuest – Premium Property Rental Booking Platform

NestQuest is a full-stack, state-of-the-art property rental and booking platform built with the **MERN Stack** (MongoDB, Express.js, React 18, Node.js). It offers role-based user experiences, intelligent pricing recommendations, a Retrieval-Augmented Generation (RAG) AI property QA assistant, bulletproof double-booking prevention, real-time-like notifications, and on-demand PDF lease summaries.

---

## 📸 Screenshots & Previews

The following sections are pre-configured placeholders for application screenshots. Replace these image paths with your screenshots.

<div align="center">
  <h3>1. Tenant Property Search & Filters Portal</h3>
  <!-- PLACEHOLDER: Upload tenant_search.png to a "docs/screenshots" directory and link it below -->
  <img src="./docs/screenshots/tenant_search.png" alt="Tenant Property Search & Filters Portal" width="85%" style="border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 20px;" />
  <p><em>Tenant home page featuring search terms, price sliders, BHK filters, and sorted paginated results.</em></p>
</div>

<div align="center">
  <h3>2. AI-Powered Property Detail & QA RAG Chat</h3>
  <!-- PLACEHOLDER: Upload property_detail_ai_chat.png to a "docs/screenshots" directory and link it below -->
  <img src="./docs/screenshots/property_detail_ai_chat.png" alt="AI RAG Assistant Chat" width="85%" style="border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 20px;" />
  <p><em>Property details page showcasing image carousels, customer reviews, and the Groq-powered AI property assistant.</em></p>
</div>

<div align="center">
  <h3>3. Owner Analytics Dashboard & AI Price Suggester</h3>
  <!-- PLACEHOLDER: Upload owner_dashboard_price_estimator.png to a "docs/screenshots" directory and link it below -->
  <img src="./docs/screenshots/owner_dashboard_price_estimator.png" alt="Owner Dashboard & Price Estimator" width="85%" style="border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 20px;" />
  <p><em>Owner dashboard displaying listing metrics, aggregated booking analytics, and the AI rental estimator.</em></p>
</div>

<div align="center">
  <h3>4. Interactive Real-Time Notifications Dropdown</h3>
  <!-- PLACEHOLDER: Upload notification_dropdown.png to a "docs/screenshots" directory and link it below -->
  <img src="./docs/screenshots/notification_dropdown.png" alt="Interactive Notifications Dropdown" width="85%" style="border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 20px;" />
  <p><em>Navbar-integrated dropdown showing booking updates, requests, read/unread states, and bulk read actions.</em></p>
</div>

<div align="center">
  <h3>5. Generated Professional Lease Agreement Summary (PDF)</h3>
  <!-- PLACEHOLDER: Upload generated_lease_pdf.png to a "docs/screenshots" directory and link it below -->
  <img src="./docs/screenshots/generated_lease_pdf.png" alt="Generated Lease Agreement Summary PDF" width="85%" style="border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 20px;" />
  <p><em>Sample PDF lease document compiled dynamically with developer metadata, financial figures, and verification stamp.</em></p>
</div>

---

## 🏗️ System Architecture & Workflow

NestQuest uses a decoupled model-view-controller (MVC) backend architecture connecting to a React 18 single-page application (SPA).

```mermaid
graph TD
    %% Clients
    subgraph Client [Client-Side App React 18 / Vite]
        Tenant[Tenant Interface]
        Owner[Owner Dashboard]
        API_Client[Axios Interceptor client]
    end

    %% Web Services / API
    subgraph Server [Backend REST Engine Express.js]
        Router[API Routing Hub]
        AuthMW[Auth Middleware Route Protection]
        RateMW[Rate-Limit / Helmet Security]
        Controllers[Controller Controllers]
    end

    %% Persistent Databases and Third-Party API integrations
    subgraph Datastores [Integrated Services & Databases]
        DB[(MongoDB Database)]
        Cloudinary[(Cloudinary Content CDN)]
        Groq[Groq AI API Engine llama-3.3-70b-versatile]
    end

    Tenant -->|User Inputs| API_Client
    Owner -->|User Inputs| API_Client
    API_Client -->|REST requests with Authorization Headers| RateMW
    RateMW --> Router
    Router --> AuthMW
    AuthMW --> Controllers

    Controllers -->|Mongoose Queries| DB
    Controllers -->|Upload Image Streams| Cloudinary
    Controllers -->|Contextual Prompt Queries RAG| Groq
```

### Data Layer Interactions
* **MongoDB**: Handles all persistence layer updates (Users, Properties, Bookings, Reviews, Notifications) using strict schema configurations in Mongoose.
* **Cloudinary Storage**: File buffers parsed by `multer` are written directly to Cloudinary. The backend saves returned CDN URLs.
* **Groq API**: Large Language Model interface powered by `llama-3.3-70b-versatile` executing fast text-completion and JSON generation queries.

---

## ✨ Features & Core Capabilities

### 1. 🤖 AI Rental Intelligence
NestQuest is equipped with two AI tools powered by the Groq API:
* **RAG Property Q&A Assistant**: Located on the property detail page. When a tenant submits a question, the server pulls the property's specifications and its first 5 reviews, builds a system prompt representing that context, and queries Groq. If Groq is unavailable, it uses an error handler to reply with a user-friendly message rather than failing.
* **AI Price Estimator (Rent Suggester)**: Accessible on the owner's property addition form. It captures the property description, location, and configuration (BHK/Baths), performs a regex database query for nearby comparisons, compiles them as context, and queries Groq. The model returns a strictly formatted JSON payload with recommended rent boundaries (`min_rent`, `max_rent`, `suggested_rent`) and detailed market reasoning.

### 2. 🛡️ Intelligent Double-Booking Prevention
To maintain booking integrity:
* **Client Validation & Single-Request Cap**: Mongoose applies a compound unique index `{ propertyId: 1, tenantId: 1 }` preventing a tenant from sending multiple active pending requests to the same listing.
* **Property Availability Lock**: If a property's `availability` field is set to `false`, new booking requests are rejected immediately.
* **Automated Request Resolution**: The moment an owner **approves** a booking request:
  1. The target property is flagged as unavailable (`availability = false`).
  2. The server executes a bulk database update to automatically **reject** all other pending booking requests for that property.
* **Automatic Restoration**: If an approved booking is cancelled or marked complete, the property is set back to available (`availability = true`) for new searches and booking requests.

### 3. 🔔 Real-Time Notification Center
NestQuest includes a polling-based notification system:
* **Central Database Model**: Every notification document stores its recipient, sender, booking link, type (`booking_request` or `booking_status`), title, message, and read status.
* **Automated Lifecycle Triggers**: 
  - A tenant submits a booking $\rightarrow$ A `booking_request` notification is sent to the owner.
  - An owner approves/rejects a booking $\rightarrow$ A `booking_status` notification is sent to the tenant.
* **Interactive UI Panel**: The frontend Navbar includes a notification bell showing unread counts.
* **Polling System**: Every 20 seconds, the client fetches updates from `GET /api/notifications`. It features single-click read confirmation (`PATCH /api/notifications/:id/read`) and bulk read functionality (`PATCH /api/notifications/read-all`).

### 4. 📄 Dynamic PDF Lease Summary Generator
Once an owner approves a booking, the tenant can compile and download an official Lease Agreement Summary document directly from their dashboard:
* **Client-Side Generation**: Engineered using `jsPDF` for zero-overhead local document compilation.
* **Design Structure**:
  - **Brand Header**: Navy banner (`#0f172a` primary theme) with logo and title headers.
  - **Parties to Agreement**: Structured side-by-side details showing Landlord and Tenant names and emails.
  - **Property Specifications**: Title, location coordinates/text, and BHK layout.
  - **Financial Summary Grid**: Clear highlight box detailing monthly rent (formatted in INR), move-in date, and lease term duration.
  - **Standard Memorandum & Rules**: Guidelines regarding rent timelines, property care, and regulatory constraints.
  - **Signature Blocks & Seal**: Designate signature lines and a green "APPROVED" stamp box.

### 5. 📊 MongoDB Aggregation Analytics
The owner's dashboard calculates live metrics using MongoDB multi-stage aggregation pipelines:
* **Listing Metrics**: Computes the total properties listed and overall average user review ratings.
* **Request Pipeline Breakdown**: Counts bookings grouped by status categories (`approved`, `pending`, `rejected`).
* **Listing Popularity Rank**: Performs `$lookup` joins joining properties to bookings, counting total requests per listing, and returning them sorted in descending order of frequency.

---

## 🛠️ Technology Stack & Dependencies

### Backend Dependencies (`backend/package.json`)
* **Framework**: `express` (v4.18.2) – Routing and controllers.
* **Database**: `mongoose` (v7.6.3) – Schema definition, aggregations, and validation.
* **Security & Auth**: `bcryptjs` (v2.4.3), `jsonwebtoken` (v9.0.2), `helmet` (v7.1.0), `cors` (v2.8.5), and `express-rate-limit` (v7.1.4).
* **Upload Pipeline**: `multer` (v1.4.5-lts.1), `cloudinary` (v2.10.0), and `multer-storage-cloudinary` (v4.0.0).
* **Utilities**: `dotenv` (v16.3.1) and `express-validator` (v7.0.1).

### Frontend Dependencies (`frontend/package.json`)
* **Core Library**: `react` & `react-dom` (v18.2.0) – SPA component rendering.
* **SPA Routing**: `react-router-dom` (v6.20.1) – Browser routing and role-based guards.
* **Data Fetching & Cache**: `@tanstack/react-query` (v5.8.4) – Client state caching.
* **Style Engine**: `tailwindcss` (v3.3.5) – Layouts and spacing.
* **Document Compilation**: `jspdf` (v4.2.1) – Local lease summaries generation.
* **Icons & Toast**: `lucide-react` (v0.294.0) and `react-hot-toast` (v2.4.1).

---

## 📁 Project Directory Structure

```
rental-system/
├── backend/
│   ├── config/             # Cloudinary configuration
│   ├── controllers/        # Controllers (ai, auth, booking, owner, property, review, upload, notification)
│   ├── middleware/         # Middleware (auth, errorHandler, validation)
│   ├── models/             # Mongoose schemas (User, Property, Booking, Review, Notification)
│   ├── routes/             # Express endpoints
│   ├── utils/              # JWT signing helper
│   ├── server.js           # Server configuration and startup
│   ├── groq-debug.js       # CLI utility to test Groq connection and keys
│   ├── Dockerfile
│   └── Dockerfile.dev
├── frontend/
│   ├── src/
│   │   ├── components/     # UI elements (Navbar, Badges, Dropzones, Spinners)
│   │   ├── context/        # Global AuthContext
│   │   ├── pages/          # Pages (Dashboards, Detail Views, Login, Search Portal)
│   │   └── utils/          # Axios client with interceptors
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   ├── nginx.conf          # Nginx configurations for React build
│   └── vercel.json         # Vercel deployment configurations
├── docker-compose.yml      # Multi-container developer configuration
├── docker-compose.prod.yml # Production multi-container config
└── render.yaml             # Render deployment blueprint
```

---

## 📡 API Directory Reference

All endpoints are prefixed with `/api`. Protected endpoints require a valid JWT header (`Authorization: Bearer <token>`) or cookie session.

### 🔑 Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `POST` | `/signup` | Public | Register a new user with a `'tenant'` or `'owner'` role. |
| `POST` | `/login` | Public | Login credentials check, issues JWT. |
| `POST` | `/logout` | Private | Clears HTTP-only JWT cookies. |
| `GET` | `/me` | Private | Retrieve logged-in user profile. |
| `PUT` | `/me` | Private | Modify name, email, or profile picture url. |

### 🏠 Property Directory (`/api/properties`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/` | Public | Paginated listings with search query filtering. |
| `GET` | `/my-properties` | Owner | Lists properties uploaded by the logged-in owner. |
| `GET` | `/:id` | Public | Retrieve a property's details. |
| `POST` | `/` | Owner | Add a new listing with configuration inputs. |
| `PUT` | `/:id` | Owner | Modify an existing listing (restricted to the property owner). |
| `DELETE` | `/:id` | Owner | Delete a listing from the database (restricted to the property owner). |
| `POST` | `/:id/chat` | Public | Contextual AI chat assistant using local database RAG context. |

### 📅 Booking Pipeline (`/api/bookings`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `POST` | `/` | Tenant | Request a booking with move-in dates and lease duration. |
| `GET` | `/my-bookings` | Tenant | List booking requests submitted by the logged-in tenant. |
| `GET` | `/owner-requests` | Owner | List incoming booking requests for the owner's listings. |
| `GET` | `/:id` | Private | Retrieve booking particulars (authorized users only). |
| `PATCH` | `/:id/status` | Owner | Approve or reject a booking request. Triggers status changes. |
| `DELETE` | `/:id` | Tenant | Cancel a booking request (deletes pending, updates approved). |

### ⭐ Reviews & Ratings (`/api/reviews`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/property/:propertyId` | Public | Get all reviews for a specific property. |
| `POST` | `/property/:propertyId` | Tenant | Write a review. Requires an approved booking and is capped at 1 review per property. |
| `GET` | `/can-review/:propertyId`| Tenant | Verify a tenant's eligibility to submit feedback. |
| `DELETE` | `/:id` | Tenant | Delete a review (restricted to the review author). |

### 🔔 Notification Center (`/api/notifications`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/` | Private | Retrieve notifications, sorted by creation date. |
| `PATCH` | `/read-all` | Private | Mark all unread notifications as read. |
| `PATCH` | `/:id/read` | Private | Mark a specific notification as read. |

### ☁️ File Uploads (`/api/upload`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `POST` | `/` | Private | Upload one image file to Cloudinary. Returns the image URL. |
| `POST` | `/multiple` | Private | Upload up to 5 images to Cloudinary. Returns target URL lists. |
| `DELETE` | `/:publicId` | Private | Remove a media file from Cloudinary using its public ID. |

### 🤖 AI Utilities (`/api/ai`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `POST` | `/suggest-price` | Public | Recommends a rent range based on location keywords and details. |

### 📊 Owner Dashboard (`/api/owner`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/analytics` | Owner | Retrieve owner property counts, overall review ratings, and booking statistics. |

---

## ⚙️ Environment Configuration

Set up these configuration files before starting the application:

### Backend `.env` configuration (`backend/.env`)
```env
PORT=5000
MONGO_URI=mongodb://mongodb:27017/rental_db        # For local development
JWT_SECRET=your_32_character_jwt_secret_key_here  # Secret key for JWT signatures
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
GROQ_API_KEY=your_groq_api_access_key_here
GROQ_API_URL=https://api.groq.com/openai/v1
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### Frontend `.env` configuration (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000
```

---

## 🚀 Quick Start Guide

### Option 1: Docker (Recommended)
Ensure Docker and Docker Compose are installed, then run:

```bash
# 1. Clone the project repository
git clone <repository-url>
cd rental-system

# 2. Set up environment configurations
cp backend/.env.example backend/.env
# Edit backend/.env and populate credentials (CLOUDINARY_*, GROQ_API_KEY)

# 3. Start all services
docker-compose up --build
```
* **Frontend**: `http://localhost:5173`
* **Backend API**: `http://localhost:5000`
* **MongoDB**: `mongodb://localhost:27017`

### Option 2: Manual Installation
Ensure Node.js 18+ and a local MongoDB instance are running.

#### 1. Start the Backend API
```bash
cd backend
npm install
npm run dev
```

#### 2. Start the React Frontend
```bash
cd ../frontend
npm install
npm run dev
```

---

## ☁️ Deployment Guide

### 1. Database Setup (MongoDB Atlas)
1. Register a cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Set Network Access limits to `0.0.0.0/0` (or add your server IP).
3. Create a Database User with read and write permissions.
4. Copy the Mongoose URI string and assign it to `MONGO_URI` in the backend configuration.

### 2. Media storage Setup (Cloudinary)
1. Create an account on [Cloudinary](https://cloudinary.com).
2. Retrieve the `Cloud Name`, `API Key`, and `API Secret` from your console dashboard.
3. Save these values in the backend `.env`.

### 3. API Deployment (Render)
1. Add a new Web Service on [Render](https://render.com).
2. Select and connect your repository.
3. Configure these settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
4. Paste all variables from `backend/.env` into Render's Environment Variables page.

### 4. Client Deployment (Vercel)
1. Create a project on [Vercel](https://vercel.com) and link your repository.
2. Select `frontend` as the Root Directory.
3. Select **Vite** as the Framework Preset.
4. Set the Environment Variable `VITE_API_URL` to point to your deployed Render API url.
5. Deploy, then update the backend `CLIENT_URL` configuration to point to your Vercel deployment URL.

---

## 📄 License

This project is licensed under the MIT License.
