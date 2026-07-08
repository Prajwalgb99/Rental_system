# 🏡 NestQuest – Property Rental Booking System Project Summary

This document provides a comprehensive summary of the NestQuest Property Rental Booking platform. It details the complete architecture, features, database models, technical stack, file registry, and communication flows built into the system.

---

## 🛠️ Technology Stack & Dependencies

The project is built using a **decoupled MERN (MongoDB, Express, React, Node.js) architecture** backed by containerization and cloud service integrations.

### 1. Backend Dependencies (`backend/package.json`)
*   **Core**: `express` (v4.18.2) - Minimalist web routing framework.
*   **Database**: `mongoose` (v7.6.3) - MongoDB object modeling (ODM).
*   **Security & Encryption**: 
    *   `bcryptjs` (v2.4.3) - Hashing user passwords.
    *   `jsonwebtoken` (v9.0.2) - Creating and verifying authentication signatures.
    *   `helmet` (v7.1.0) - Setting secure HTTP response headers.
    *   `express-rate-limit` (v7.1.4) - Protecting against brute-force/DDoS attacks.
    *   `cors` (v2.8.5) - Handling cross-origin requests.
*   **Parsers & File Uploads**:
    *   `cookie-parser` (v1.4.6) - Parsing incoming request cookies.
    *   `multer` (v1.4.5-lts.1) - Middleware for parsing `multipart/form-data`.
    *   `cloudinary` (v2.10.0) - Remote image hosting service.
    *   `multer-storage-cloudinary` (v4.0.0) - Multer storage engine configuration.
*   **Logging & Validation**:
    *   `morgan` (v1.10.0) - HTTP request logger.
    *   `express-validator` (v7.0.1) - Request payload validator.
    *   `dotenv` (v16.3.1) - Loading configuration variables from `.env`.
*   **DevTools**: `nodemon` (v3.0.1) - Hot-reloading server utility.

### 2. Frontend Dependencies (`frontend/package.json`)
*   **Core**: `react` (v18.2.0) and `react-dom` (v18.2.0) - Presentation and DOM updates.
*   **Routing**: `react-router-dom` (v6.20.1) - SPA routing and navigation guards.
*   **State Management & Data Fetching**:
    *   `@tanstack/react-query` (v5.8.4) - Query state caching and synchronization.
    *   `axios` (v1.6.2) - HTTP requests client with interceptors.
*   **UI & Design**:
    *   `tailwindcss` (v3.3.5) - Utility-first styling framework.
    *   `lucide-react` (v0.294.0) - Vector icon pack.
    *   `react-hot-toast` (v2.4.1) - Interactive snackbar notifications.
*   **Bundler**: `vite` (v8.0.10) - Rapid compilation and dev environment.

---

## 🏗️ System & Database Architecture

```
                             +-----------------------+
                             |     User Browser      |
                             |   (React 18 / Vite)   |
                             +-----------+-----------+
                                         |
                                         v (HTTPS / REST)
                             +-----------+-----------+
                             |   Express API Gateway |
                             |    (Helmet / Rate)    |
                             +-----------+-----------+
                                         |
            +----------------------------+----------------------------+
            |                            |                            |
            v (Mongoose TCP)             v (HTTPS / SDK)              v (HTTPS / REST)
+-----------+-----------+    +-----------+-----------+    +-----------+-----------+
|    MongoDB Database   |    |      Cloudinary       |    |     Groq AI Engine    |
|   (Docker / Atlas)    |    |  (Image Storage CDN)  |    |  (Llama-3.3 Model)    |
+-----------------------+    +-----------------------+    +-----------------------+
```

### Database Models (`backend/models/`)

#### 1. User Model (`User.js`)
Stores user accounts, credentials, and access roles.
*   **Fields**:
    *   `name` (String, Required, Trimmed)
    *   `email` (String, Required, Unique, Lowercase, Trimmed, Validated)
    *   `password` (String, Required, Minimum 6 characters, Hidden from queries by default using `select: false`)
    *   `role` (String, Enum: `['tenant', 'owner']`, Default: `'tenant'`)
    *   `avatar` (String)
    *   `createdAt` (Date, Auto)
*   **Lifecycle Hooks**:
    *   `pre('save')`: Hashes plaintext passwords using `bcryptjs` with a cost factor of 12 before database persistence. Only runs when the password field is modified.

#### 2. Property Model (`Property.js`)
Stores property listing descriptions, rental criteria, and rating summaries.
*   **Fields**:
    *   `title` (String, Required, Trimmed)
    *   `description` (String, Required, Trimmed)
    *   `location` (String, Required, Trimmed)
    *   `rent` (Number, Required, Minimum 0)
    *   `bedrooms` (Number, Required, Minimum 1)
    *   `bathrooms` (Number, Required, Minimum 1)
    *   `propertyType` (String, Required, Enum: `['apartment', 'house', 'villa', 'studio', 'commercial']`)
    *   `images` (Array of Strings, Max 5 URLs)
    *   `availability` (Boolean, Default: `true`)
    *   `ownerId` (ObjectId referencing `User`, Required)
    *   `averageRating` (Number, Default: `0`, Min 0, Max 5)
    *   `reviewCount` (Number, Default: `0`)
*   **Indexes**:
    *   `location: 'text', title: 'text'` (For case-insensitive free-text searches)
    *   `rent: 1` (For rent range filter indexing)
    *   `ownerId: 1` (For rapid owner dashboard loading)

#### 3. Booking Model (`Booking.js`)
Tracks renting requests, tenancy durations, and workflow approvals.
*   **Fields**:
    *   `propertyId` (ObjectId referencing `Property`, Required)
    *   `tenantId` (ObjectId referencing `User`, Required)
    *   `ownerId` (ObjectId referencing `User`, Required)
    *   `moveInDate` (Date, Required)
    *   `duration` (Number, Required - in months, Minimum 1, Maximum 36)
    *   `status` (String, Enum: `['pending', 'approved', 'rejected', 'cancelled', 'completed']`, Default: `'pending'`)
    *   `createdAt` (Date, Auto)
*   **Indexes**:
    *   Compound unique index: `{ propertyId: 1, tenantId: 1 }` (Prevents a tenant from submitting duplicate active booking requests for the same property).

#### 4. Review Model (`Review.js`)
Stores property feedback and triggers calculations for total ratings.
*   **Fields**:
    *   `propertyId` (ObjectId referencing `Property`, Required)
    *   `userId` (ObjectId referencing `User`, Required)
    *   `rating` (Number, Required, Min 1, Max 5)
    *   `comment` (String, Required, Trimmed)
    *   `createdAt` (Date, Auto)
*   **Indexes**:
    *   Compound unique index: `{ propertyId: 1, userId: 1 }` (Restricts users to one review per property).
*   **Lifecycle Hooks**:
    *   `post('save')` and `post('findOneAndDelete')`: Uses MongoDB aggregation pipelines to calculate average ratings and review counts for a property, then updates the corresponding `Property` document:
    ```javascript
    reviewSchema.statics.calculateAverageRating = async function(propertyId) {
      const stats = await this.aggregate([
        { $match: { propertyId } },
        { $group: { _id: '$propertyId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } }
      ]);
      await mongoose.model('Property').findByIdAndUpdate(propertyId, {
        averageRating: stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0,
        reviewCount: stats.length > 0 ? stats[0].count : 0
      });
    };
    ```

---

## 🔒 Security Configurations & Guard Rails

The platform implements security measures throughout the full request lifecycle:

*   **API Rate Limiting**: REST endpoints are guarded by `express-rate-limit`. Capped at 1,000 requests (production) or 5,000 requests (development) per 15 minutes per IP.
*   **Secure Headers**: Configured using `helmet` to prevent common attacks like clickjacking and cross-site scripting (XSS).
*   **CORS (Cross-Origin Resource Sharing)**: Requests are restricted to the origin specified by the `CLIENT_URL` environment variable.
*   **SQL Injection & Sanitization**: Restricts raw database payloads using strict Mongoose schema validation. Inputs are sanitized and formatted using `express-validator`.
*   **Session Security (Dual-Auth)**:
    1.  **JSON Payload**: JWTs returned in API response bodies are cached in the client's `localStorage` to authorize standard Axios request headers.
    2.  **HTTP-Only Cookies**: Set in client response cookies, preventing client-side scripts from reading the token, mitigating XSS-based theft.
*   **Axios Interceptors (`frontend/src/utils/api.js`)**:
    *   **Request Interceptor**: Automatically pulls JWTs from `localStorage` and appends them to outgoing headers as `Authorization: Bearer <token>`.
    *   **Response Interceptor**: Monitors API responses. If it catches a `401 Unauthorized` response (expired or revoked tokens), it triggers a clean logout: purges local caches and redirects the browser to `/login`.
*   **Frontend Route Guards (`frontend/src/App.jsx`)**:
    *   `PrivateRoute`: Directs unauthorized sessions away from private directories.
    *   `OwnerRoute`: Restricts page rendering to authenticated users with the role `'owner'`.
    *   `TenantRoute`: Restricts page rendering to authenticated users with the role `'tenant'`.
    *   `GuestRoute`: Reroutes authenticated sessions away from login/signup views.

---

## ⚡ Core Workflows & Logic

### 1. The RAG AI Property Assistant Chat
Allows tenants to ask questions about a specific property listing.
*   **Route**: `POST /api/properties/:id/chat`
*   **Logic**:
    1.  Fetches property specifications (bedrooms, bathrooms, description, location) from the `properties` collection.
    2.  Queries the first 5 guest reviews from the `reviews` collection to capture tenant feedback.
    3.  Builds a system prompt instructing the LLM to act as a Property Assistant and **only** answer based on the provided specifications and reviews.
    4.  Transmits history, system prompt, and user query to Groq (`llama-3.3-70b-versatile`).
    5.  **Fallback Handlers**: If the Groq connection fails, the controller intercepts the error and returns a friendly message (*"AI service is currently unavailable. Please contact the owner."*) rather than crashing.

### 2. AI Price Suggester (Rental Estimator)
Helps property owners estimate competitive monthly rents when building listings.
*   **Route**: `POST /api/ai/suggest-price`
*   **Logic**:
    1.  Captures location, BHK details, and description from the user payload.
    2.  Extracts the first keyword of the location (e.g. `"Indiranagar"` from `"Indiranagar, Bangalore"`) and performs a regex database search for up to 5 properties.
    3.  Assembles a prompt compiling these database listings as comparison market context.
    4.  Requests a rent price analysis from Groq, instructing the model to reply in a strict JSON format containing `min_rent`, `max_rent`, `suggested_rent`, and `reasoning`.
    5.  Parses the JSON response and returns the price estimates to the owner's creation dashboard.

### 3. Image Upload Pipeline
*   **Routes**: `POST /api/upload` (single image) and `POST /api/upload/multiple` (max 5 images).
*   **Logic**:
    1.  Frontend uses `ImageUpload.jsx` dropzone to queue files.
    2.  Files are sent as `multipart/form-data` and parsed by `multer`.
    3.  The backend routes file buffers directly to Cloudinary using the configured Cloudinary engine.
    4.  Images are resized to a maximum of 1200px (width) and 800px (height), converted to optimized formats, and stored in the `rental-properties/` directory.
    5.  Cloudinary returns CDN image URLs and unique public IDs, which are saved in the Property document.

### 4. Owner Analytics Calculations
*   **Route**: `GET /api/owner/analytics`
*   **Logic**: Uses three parallel MongoDB aggregation queries:
    1.  Groups owner listings to calculate the total property count and average review rating.
    2.  Groups bookings to return requests counts sorted by status (`approved`, `pending`, `rejected`).
    3.  Performs a `$lookup` join on properties and groups bookings per listing, sorting them in descending order by request frequency.

---

## 📡 API Reference Endpoint Table

### 1. Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `POST` | `/signup` | Public | Registers a new account with a `'tenant'` or `'owner'` role. |
| `POST` | `/login` | Public | Validates credentials, issues JWT token and cookies. |
| `POST` | `/logout` | Private | Clears cookies on the server and invalidates client sessions. |
| `GET` | `/me` | Private | Retrieves the profile document of the logged-in user. |
| `PUT` | `/me` | Private | Modifies profile specifications (name, email, avatar). |

### 2. Properties (`/api/properties`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/` | Public | Paginated list of listings with location, rent, BHK, and type filters. |
| `GET` | `/my-properties` | Owner | Lists all properties uploaded by the logged-in owner. |
| `GET` | `/:id` | Public | Retrieves a single property's full details. |
| `POST` | `/` | Owner | Creates a property listing (includes inputs schema validation). |
| `PUT` | `/:id` | Owner | Modifies property listing data (must be the property owner). |
| `DELETE` | `/:id` | Owner | Deletes listing from DB (must be the property owner). |
| `POST` | `/:id/chat` | Public | Property QA chat using Retrieval-Augmented Generation (RAG). |

### 3. Bookings (`/api/bookings`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `POST` | `/` | Tenant | Submits a new booking request for a property. |
| `GET` | `/my-bookings` | Tenant | Lists booking requests and statuses submitted by the tenant. |
| `GET` | `/owner-requests` | Owner | Lists incoming booking requests for the owner's properties. |
| `GET` | `/:id` | Owner/Tenant | Retrieves details of a specific booking. |
| `PATCH` | `/:id/status` | Owner | Updates booking status (`'approved'` or `'rejected'`). |
| `DELETE` | `/:id` | Tenant | Cancels a pending booking request. |

### 4. Reviews & Ratings (`/api/reviews`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/property/:propertyId` | Public | Returns reviews written for a property. |
| `POST` | `/property/:propertyId` | Tenant | Creates a review (must have an approved booking, max 1 review). |
| `GET` | `/can-review/:propertyId`| Tenant | Returns review eligibility details (`canReview`, `hasReviewed`). |
| `DELETE` | `/:id` | Tenant | Deletes a review (must be the author of the review). |

### 5. Media Uploads (`/api/upload`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `POST` | `/` | Private | Uploads a single image to Cloudinary, returning the URL. |
| `POST` | `/multiple` | Private | Uploads up to 5 images to Cloudinary, returning their URLs. |
| `DELETE` | `/:publicId` | Private | Deletes an image from Cloudinary using its public ID. |

### 6. AI Tools (`/api/ai`)
| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `POST` | `/suggest-price` | Public | Recommends a rent range based on type, BHK, location, and details. |

---

## 📁 Workspace Directory Structure & File Registry

### Backend Layout (`backend/`)
*   `config/`
    *   [cloudinary.js](file:///p:/rental-system/backend/config/cloudinary.js) - Sets up Cloudinary accounts and integrates Multer arrays.
*   `controllers/`
    *   [aiController.js](file:///p:/rental-system/backend/controllers/aiController.js) - Orchestrates RAG AI Property Chats and Price Recommendations.
    *   [authController.js](file:///p:/rental-system/backend/controllers/authController.js) - Handles logins, credentials verification, logouts, and updates.
    *   [bookingController.js](file:///p:/rental-system/backend/controllers/bookingController.js) - Runs booking request pipelines, approvals, and cancellations.
    *   [ownerController.js](file:///p:/rental-system/backend/controllers/ownerController.js) - Runs MongoDB aggregation queries for owner analytics dashboards.
    *   [propertyController.js](file:///p:/rental-system/backend/controllers/propertyController.js) - Houses logic for listing additions, edits, deletes, and searches.
    *   [reviewController.js](file:///p:/rental-system/backend/controllers/reviewController.js) - Manages tenant review creations, deletions, and eligibility checks.
    *   [uploadController.js](file:///p:/rental-system/backend/controllers/uploadController.js) - Interfaces with Cloudinary storage APIs.
*   `middleware/`
    *   [auth.js](file:///p:/rental-system/backend/middleware/auth.js) - Contains `protect` and `authorize` role gateways.
    *   [errorHandler.js](file:///p:/rental-system/backend/middleware/errorHandler.js) - Custom `AppError` class and global async handler handlers.
    *   [validation.js](file:///p:/rental-system/backend/middleware/validation.js) - Validates schemas for signups, listings, and bookings.
*   `models/`
    *   [Booking.js](file:///p:/rental-system/backend/models/Booking.js) - Booking schemas and compound indexes.
    *   [Property.js](file:///p:/rental-system/backend/models/Property.js) - Property listing definitions and compound search indexes.
    *   [Review.js](file:///p:/rental-system/backend/models/Review.js) - Feedback fields and average score recalculations.
    *   [User.js](file:///p:/rental-system/backend/models/User.js) - User records and password hashing hooks.
*   `routes/`
    *   `ai.js`, `auth.js`, `bookings.js`, `owner.js`, `properties.js`, `reviews.js`, `upload.js` - Map API endpoints to middleware pipelines and controllers.
*   `utils/`
    *   [jwt.js](file:///p:/rental-system/backend/utils/jwt.js) - Utility function for signing tokens and setting cookies.
*   [server.js](file:///p:/rental-system/backend/server.js) - bootstraps dependencies, databases, logs, limiters, and starts listeners.
*   [groq-debug.js](file:///p:/rental-system/backend/groq-debug.js) - CLI utility to test Groq connection and API keys.
*   [perf.json](file:///p:/rental-system/backend/perf.json) - Autocannon JSON benchmark log testing property routes under load.
*   [perf_results.txt](file:///p:/rental-system/backend/perf_results.txt) - Scratch file for performance log exports.
*   `Dockerfile` & `Dockerfile.dev` - Configurations for building backend service containers.

### Frontend Layout (`frontend/`)
*   `src/components/`
    *   `BookingStatusBadge.jsx` - Renders colored status badges (Pending, Approved, Rejected).
    *   `ImageUpload.jsx` - Configures dropzones and uploads thumbnail previews for images.
    *   `LoadingSpinner.jsx` - Spinner loader component for async tasks.
    *   `Navbar.jsx` - Renders navigation headers based on the user's role.
    *   `Pagination.jsx` - Renders page selection buttons for property searches.
    *   `PropertyCard.jsx` - Renders property cards for search grids.
    *   `PropertyForm.jsx` - Manages form fields and validation checks for creating and editing properties.
    *   `StarRating.jsx` - Renders stars according to reviews scores.
*   `src/context/`
    *   `AuthContext.jsx` - Coordinates login states, token persistence, and global authentication.
*   `src/pages/`
    *   `CreateProperty.jsx` - Page template for list submissions.
    *   `EditProperty.jsx` - Verifies listing ownership and pre-loads values into the form fields.
    *   `Home.jsx` - Search layout supporting filters, sorting, and pagination.
    *   `Login.jsx` - Login portal with autofill demo credentials.
    *   `OwnerDashboard.jsx` - Performance analytics charts, review metrics, and booking manager.
    *   `PropertyDetail.jsx` - Details view featuring images carousel, booking forms, reviews list, and the AI chat assistant.
    *   `Signup.jsx` - Account signup forms with role selection.
    *   `TenantDashboard.jsx` - Lists requests, cancel options, and review submission buttons.
*   `src/utils/`
    *   `api.js` - Configures the Axios instance, headers, and token interceptors.
*   [App.jsx](file:///p:/rental-system/frontend/src/App.jsx) - Front routing registry and access guard routes.
*   [main.jsx](file:///p:/rental-system/frontend/src/main.jsx) - Bootstraps React app into DOM elements.
*   [index.css](file:///p:/rental-system/frontend/src/index.css) - Houses utility CSS classes and Tailwind imports.
*   [nginx.conf](file:///p:/rental-system/frontend/nginx.conf) - Configures production server proxy routes for React SPAs.
*   `Dockerfile` & `Dockerfile.dev` - Configurations for containerizing frontend environments.
*   [vercel.json](file:///p:/rental-system/frontend/vercel.json) - Rewrites proxy settings for client routing deployment.

### Root Deploy & Infrastructure Configurations
*   [docker-compose.yml](file:///p:/rental-system/docker-compose.yml) - Local development orchestration setting up MongoDB, API Server (with Nodemon hot-reload), and Vite client (with HMR).
*   [docker-compose.prod.yml](file:///p:/rental-system/docker-compose.prod.yml) - Production orchestration compiling Vite into Nginx server ports and connecting the Node container.
*   [render.yaml](file:///p:/rental-system/render.yaml) - Blueprint deployment files for launching API services on Render.
*   [Procfile](file:///p:/rental-system/Procfile) - Declares start commands for Heroku/Render hosting.

---

## 🚀 Environment Configurations & Deployment

### Environment Variable Requirements

#### Backend Environment Configuration (`backend/.env`)
```env
PORT=5000                                          # API listen port
MONGO_URI=mongodb://mongodb:27017/rental_db        # MongoDB connection URI
JWT_SECRET=your_32_character_jwt_secret_key_here  # Secret key for token verification
JWT_EXPIRES_IN=7d                                  # Token expiration lifespan
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name  # Cloudinary cloud identifier
CLOUDINARY_API_KEY=your_cloudinary_api_key        # Cloudinary API key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret  # Cloudinary API secret
GROQ_API_KEY=your_groq_api_access_key_here         # Groq API access token
GROQ_API_URL=https://api.groq.com/openai/v1        # Groq API base URL
CLIENT_URL=http://localhost:5173                   # Client URL for CORS policy restriction
NODE_ENV=development                               # Running environment context
```

#### Frontend Environment Configuration (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000                 # API Gateway address
```

### Production Setup
1.  **MongoDB Atlas**: Set up network access limits (`0.0.0.0/0` or the production server IP), create database credentials, and paste the connection string into the backend `MONGO_URI`.
2.  **API Deployment (Render)**: Set the root directory to `backend`, define environment variables, and map the launch commands. Alternatively, connect using `render.yaml`.
3.  **Client Deployment (Vercel)**: Import the repository, select `frontend` as the root directory, set the Vite presets, declare `VITE_API_URL` pointing to the Render backend, and deploy.
4.  **CORS Update**: Update `CLIENT_URL` in the Render environment variables to the Vercel app domain.
