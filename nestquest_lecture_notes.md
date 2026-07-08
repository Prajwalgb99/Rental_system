# NestQuest Course Lecture Notes: High-Level Architecture & File Registry 📚
*An educational study guide containing Lecture 1 (System Introduction, Stack, and Communication) and Lecture 2 (Folder Structures and Complete File Registry).*

---

# Lecture 1: System Architecture & Problem Overview

Welcome to Web Architecture 101! In this session, we break down the foundational principles, architectural decisions, technology stack, and high-level communications of the NestQuest Property Rental Booking Platform.

---

## 1. What Problem Does NestQuest Solve?

In traditional property rental systems, both property owners (landlords) and tenants experience constant friction:

*   **For Tenants:** 
    *   Finding a home involves shifting through outdated listings with sparse information.
    *   Getting answers to basic questions (e.g., *"Is this studio apartment pet-friendly?"* or *"What did previous tenants say about the landlord?"*) usually requires contacting the owner directly and waiting hours or days for a response.
*   **For Owners:**
    *   Setting a fair, competitive monthly rent is difficult without manual market research.
    *   Managing rental applications via email or messages is chaotic and unorganized.

**NestQuest solves these problems by:**
1.  Providing a unified, role-based platform where landlords can list properties and tenants can request bookings.
2.  **Integrating AI-powered Retrieval-Augmented Generation (RAG):**
    *   An **AI Property Assistant** that automatically answers tenant questions instantly by analyzing the property description and past reviews.
    *   An **AI Rental Estimator** that looks at actual database listings in the same area to suggest a data-backed price range for landlords.

---

## 2. Main Features

We can split the system's capabilities into four main categories:

| Feature Category | Capability | Real-World Example |
| :--- | :--- | :--- |
| **User & Role Management** | Secure signup/login with distinct **Owner** and **Tenant** profiles. | A user logs in as an *Owner* to post listings, while another logs in as a *Tenant* to request bookings. |
| **Property & Listings** | Full CRUD capabilities for Owners; advanced search, filter, and pagination for Tenants. | A tenant filters properties by `Location: Indiranagar`, `Min Rent: ₹15,000`, and `Type: Villa`. |
| **Booking & Reviews** | Interactive workflow (Send request $\rightarrow$ Approve/Reject). Single review lock. | A tenant requests a booking; the owner approves. Once approved, the tenant gets permission to write a 5-star review. |
| **AI Assistants (RAG)** | 1. Property Chat (Tenant-facing)<br>2. Price Suggester (Owner-facing) | A tenant asks: *"Does this place have parking?"* The AI reads the property description and replies: *"Yes, it includes a reserved parking spot."* |

---

## 3. Why This Architecture Was Chosen

This project is built using a **decoupled Client-Server (SPA + REST API)** model. Let's look at why this design was selected:

1.  **Strict Separation of Concerns:** The frontend (user interface) knows nothing about how database queries are made, and the backend (server) knows nothing about how buttons are styled. This makes the code modular, easier to debug, and permits different teams to work on the client and server simultaneously.
2.  **Stateless API Design (Scale-ready):** By using **JSON Web Tokens (JWT)** for authentication, the server doesn't store active user sessions in its memory. If your user base grows from 100 to 100,000, you can spin up 5 copies of the backend server behind a load balancer, and they will all work perfectly without needing to share session files.
3.  **Model-View-Controller (MVC) Pattern (Organized Backend):** The backend splits code into:
    *   `Models`: The shape of data (Database Schemas).
    *   `Controllers`: The brain (Business logic, calculations).
    *   `Routes`: The street map (Endpoints connecting incoming URLs to the right controllers).
4.  **Static Client Hosting (Fast & Cheap):** The React frontend compiles down to simple HTML, CSS, and JS files. This allows us to host it on a global CDN (Content Delivery Network like Vercel) right next to the users, yielding instant load speeds.

---

## 4. Tech Stack and Selection Rationale

Here is the toolbelt we chose and the academic reasoning for each:

```
                      +-------------------+
                      |    NestQuest      |
                      |    Tech Stack     |
                      +---------+---------+
                                |
        +-----------+-----------+-----------+-----------+
        |           |           |           |           |
    [React]     [Node/Exp]  [MongoDB]    [Groq]   [Cloudinary]
   (Frontend)   (Backend)   (Database)    (AI)      (Media)
```

*   **React & Vite (Frontend):** React allows us to build a dynamic single-page application (SPA). Instead of reloading the page on every click, React redraws elements smoothly. Vite is our modern build tool; it compiles JavaScript instantly during development and bundles it efficiently for production.
*   **Tailwind CSS (Styling):** A utility-first CSS framework. It allows us to write styles directly inside components without writing massive, unmanageable `.css` files, keeping design systems cohesive.
*   **Node.js & Express (Backend):** Node runs JavaScript directly on the server. Using JavaScript for both frontend and backend reduces mental context-switching. Express is a minimalist framework that handles server routing, request payloads, and security middleware cleanly.
*   **MongoDB & Mongoose (Database):** A document-oriented NoSQL database. Properties are complex; some have 2 bedrooms, others have 4; some have amenities like pools, others don't. Storing listings as JSON-like documents matches JavaScript objects perfectly. Mongoose sits on top of MongoDB to enforce schemas and structure.
*   **Groq API / Llama 3.3 (AI Engine):** Groq provides ultra-fast inference speed for large language models. Llama 3.3 is a highly smart open-source model. This combo ensures that our real-time RAG chats feel instant.
*   **Cloudinary & Multer (Storage):** Storing images directly in a database degrades performance. Multer catches uploaded files, and the server uploads them to Cloudinary (a specialized image hosting platform). Cloudinary automatically compresses and optimizes the images and gives us a fast URL to save in MongoDB.

---

## 5. High-Level Architecture Diagram

Here is how the entire system sits together. 

```
                                     +-----------------------------------------+
                                     |            USER BROWSER                 |
                                     |   [React Frontend (Vite & Tailwind)]    |
                                     +--------------------+--------------------+
                                                          | (HTTPS / REST)
                                                          v
+---------------------------------------------------------+---------------------------------------------------------+
|                                                   BACKEND API (Node.js & Express)                                 |
|                                                                                                                   |
|  +---------------------+        +-----------------------+        +-----------------------+        +------------+  |
|  | Security Middleware | ------>| Route Dispatcher      | ------>| Controllers           | ------>| Utils      |  |
|  | - Helmet / CORS     |        | - /api/auth           |        | - authController      |        | - JWT      |  |
|  | - Rate Limiter      |        | - /api/properties     |        | - propertyController  |        +------------+  |
|  | - JWT verification  |        | - /api/bookings       |        | - bookingController   |                        |
|  +---------------------+        | - /api/ai             |        | - aiController (RAG)  |                        |
|                                 +-----------------------+        +-----------+-----------+                        |
+------------------------------------------------------------------------------|------------------------------------+
                                                                               |
                                         +-------------------------------------+------------------------------------+
                                         |                                     |                                    |
                                         v (TCP / Mongoose)                    v (HTTPS)                            v (HTTPS)
                              +----------+----------+               +----------+----------+              +----------+----------+
                              |   DATABASE SERVER   |               |    IMAGE CLOUD      |              |   EXTERNAL LLM API  |
                              |  [MongoDB Database] |               |    [Cloudinary]     |              |   [Groq (Llama 3)]  |
                              +---------------------+               +---------------------+              +---------------------+
```

---

## 6. How Components Communicate

### A. Frontend $\leftrightarrow$ Backend
*   **Protocol:** HTTPS.
*   **Format:** The frontend sends JSON payloads in the body of requests (e.g., `POST /api/bookings`). The backend sends back structured JSON responses (e.g., `{ success: true, data: [...] }`).
*   **Auth State:** Every time the client makes a request to a protected page, it attaches the user's JWT token in the `Authorization: Bearer <token>` header, or the browser automatically attaches the HTTP-only cookie.

### B. Backend $\leftrightarrow$ Database
*   **Protocol:** MongoDB Wire Protocol (running over TCP/IP).
*   **Format:** Mongoose converts JavaScript methods (e.g., `Property.find()`) into MongoDB binary queries (BSON) and maps the results back into JavaScript objects.

### C. Backend $\leftrightarrow$ Image Cloud (Cloudinary)
*   **Protocol:** HTTPS.
*   **Flow:** When an owner uploads listing photos, the frontend sends the binary image as `multipart/form-data`. The backend receives the file chunks, streams them to Cloudinary via HTTPS, and receives a secure URL link (e.g., `https://res.cloudinary.com/.../house.jpg`) to store in MongoDB.

### D. Backend $\leftrightarrow$ AI Model (Groq API) using RAG
**Retrieval-Augmented Generation (RAG)** is a method where we enrich the AI's prompt with dynamic, live information fetched from our own database before sending the prompt to the language model. 

Here is the exact step-by-step communication flow for our RAG features:

```
[Tenant Browser]                   [Express API]                    [MongoDB]                      [Groq LLM]
       |                                 |                              |                              |
       |--- 1. Ask question ------------>|                              |                              |
       |    ("Does it have pool?")       |--- 2. Retrieve Property ---->|                              |
       |                                 |       & Reviews Details      |                              |
       |                                 |<-- 3. Return Raw Data -------|                              |
       |                                 |       (Pool: Yes, Rating: 5) |                              |
       |                                 |                                                             |
       |                                 |--- 4. Synthesize System Prompt & User Question ------------>|
       |                                 |       ("Answer using only this data...")                    |
       |                                 |<-- 5. Return Structured Text -------------------------------|
       |                                 |       ("Yes, it features a shared heated pool.")            |
       |<-- 6. Render Response ----------|                                                             |
       |    ("Yes, it features...")      |                                                             |
```

---

## 7. The Complete Request-Response Flow (Example: Property AI Chat)

Let's walk through what happens under the hood when a tenant uses the AI property chat.

1.  **Trigger:** A tenant is viewing a listing for "Oceanview Villa" and types: *"Is this place quiet?"* in the assistant chat and presses **Send**.
2.  **Dispatch:** React captures this event. An Axios module on the client makes a `POST` request to `http://localhost:5000/api/ai/chat/12345` containing `{ question: "Is this place quiet?", history: [...] }`.
3.  **Security Gatekeeping:** The request hits the Express server.
    *   **Helmet & CORS** make sure the request is from a safe origin.
    *   **Rate Limiter** checks that this IP hasn't sent thousands of requests in the last few minutes.
    *   **Auth Middleware** extracts the JWT, verifies it, and attaches the user's data to the request object (`req.user`).
4.  **Route Match:** The URL matches the pattern `/api/ai/chat/:id` and routes to `exports.chatProperty` in `aiController.js`.
5.  **Data Gathering (Retrieval):**
    *   The controller queries the database: `Property.findById(req.params.id)` to pull specifications (description, noise policies, amenities).
    *   It queries reviews: `Review.find({ propertyId })` to find what past guests said (e.g., *"Quiet street, slept great!"*).
6.  **Prompt Assembly (Augmentation):** The controller packages these database details into a structured system prompt, warning the AI model to *only* answer using this text.
7.  **Inference (Generation):** The backend initiates a fast secure call to `https://api.groq.com/openai/v1/chat/completions` using the `llama-3.3-70b-versatile` model.
8.  **Parsing & Delivery:** Groq replies with the answer text. The controller extracts the answer, formats it, and executes a `res.status(200).json({ success: true, data: { answer } })` response.
9.  **Rendering:** React receives the JSON payload, appends the answer to the chat history state array, and re-renders the chat bubbles on the screen.

---

## 8. How Data Flows Through the System

Data flows through the system along three major "highways":

*   **Authentication Data Flow:** User Input Signup/Login $\rightarrow$ Axios POST $\rightarrow$ Bcrypt Hash Password $\rightarrow$ Write to MongoDB $\rightarrow$ Generate JWT Sign $\rightarrow$ Save in localStorage/Cookie.
*   **Property Image Upload Flow:** Upload Form $\rightarrow$ Multer Buffer $\rightarrow$ Stream to Cloudinary API $\rightarrow$ Receive Image CDN URL $\rightarrow$ Write Property to MongoDB (with URL).
*   **RAG Data Flow:** User Context Query $\rightarrow$ Mongoose Database Query $\rightarrow$ Inject data into LLM System Prompt $\rightarrow$ Fetch Groq LLM API $\rightarrow$ Deliver response to UI.

---
---

# Lecture 2: Folder Structure & File Registry

Welcome to our second session! In this lecture, we detail the organization of folders and subfolders in NestQuest and catalog the responsibility of every single file in the project.

---

## 1. Folder Structure Hierarchy

```
rental-system/ (Root Directory)
├── backend/                              # Express API Engine
│   ├── config/                           # Third-party configurations
│   ├── controllers/                      # Operations & Database controller actions
│   ├── middleware/                       # Middleware pipelines
│   ├── models/                           # DB Schema Definitions
│   ├── routes/                           # Router Handlers
│   └── utils/                            # Token utilities
└── frontend/                             # React SPA Client
    └── src/                              # Main Codebase Source
        ├── components/                   # Core modular UI elements
        ├── context/                      # State stores (Auth context)
        ├── pages/                        # Main Screen Pages
        └── utils/                        # Axios instance helper
```

### Detailed Folder Catalog

*   **`backend/config/`**: Purpose: Houses configurations for external SaaS libraries and services. Communication: Interacts with routes/controllers to handle file transfers. Best Practice: Load configurations dynamically from environmental variables (`process.env`).
*   **`backend/controllers/`**: Purpose: Houses raw business operations logic and orchestrates models and responses. Communication: Receives inputs from routes/middleware, queries models, and returns JSON. Best Practice: Standardize response formats and use `asyncHandler` wrappers.
*   **`backend/middleware/`**: Purpose: Contains request-intercepting code blocks executing before controllers. Communication: Interacts with routes to filter out bad requests. Best Practice: Keep middlewares focused and granular.
*   **`backend/models/`**: Purpose: Schema-based models for MongoDB databases. Communication: Consumed by controllers to run queries. Best Practice: Add indexes on heavily queried fields like location or rent.
*   **`backend/routes/`**: Purpose: Map specific URL addresses to controller functions. Communication: Maps HTTP requests to middleware and controllers. Best Practice: Organise routers by domain resource.
*   **`backend/utils/`**: Purpose: Universal static utility helper functions. Communication: Imported by controllers/middlewares. Best Practice: Keep helper utilities stateless.
*   **`frontend/src/components/`**: Purpose: Small, reusable React UI elements. Communication: Imported inside pages to render views. Best Practice: Keep components props-driven and simple.
*   **`frontend/src/context/`**: Purpose: Application-wide global React Context Providers. Communication: Wraps the entire application and is consumed by components. Best Practice: Avoid storing heavily-mutated data sets to prevent re-renders.
*   **`frontend/src/pages/`**: Purpose: Main visual page routes mapped to views. Communication: Loaded inside the React Router routing map. Best Practice: Run async requests inside page layouts.
*   **`frontend/src/utils/`**: Purpose: Singletons for client connections and interceptors. Communication: Imported by pages/forms to run API calls. Best Practice: Inject auth header interceptors dynamically here.

---

## 2. File-by-File Registry

### Backend Files

#### server.js
*   **Purpose:** The launchpad of the API server. Connects MongoDB and starts Express.
*   **Why it exists:** Configures global middleware and mounts routers.
*   **Imports:** `express`, `mongoose`, `cors`, `cookie-parser`, `helmet`, `morgan`, `express-rate-limit`, routers (`auth`, `properties`, `bookings`, `reviews`, `upload`, `ai`, `owner`), and `errorHandler`.
*   **Exports:** `app` object.
*   **Variables:** `app`, `limiter`, `PORT`.
*   **Execution Order:** Loads configs $\rightarrow$ Boots Express $\rightarrow$ Mounts security pipelines $\rightarrow$ Routes requests $\rightarrow$ Handles exceptions $\rightarrow$ Runs server listener.
*   **Used By:** Start scripts (`package.json`).

#### groq-debug.js
*   **Purpose:** Utility to verify the connection to the Groq LLM API.
*   **Why it exists:** Diagnoses LLM connectivity problems instantly.
*   **Imports:** `dotenv`.
*   **Functions:** Self-executing async wrapper.
*   **Variables:** `apiKey`, `apiUrl`, `model`.
*   **Used By:** System administrators running diagnostics.

#### config/cloudinary.js
*   **Purpose:** Configures Cloudinary media storage and Multer.
*   **Why it exists:** Coordinates image storage locations, image sizes, and file type restrictions.
*   **Imports:** `cloudinary`, `CloudinaryStorage`, `multer`.
*   **Exports:** `cloudinary`, `upload`.
*   **Variables:** `storage`, `upload`.
*   **Used By:** `upload.js` router.

#### controllers/aiController.js
*   **Purpose:** Implements automated pricing recommendations and context-aware listing QA chat.
*   **Why it exists:** Core AI logic using RAG (Retrieval-Augmented Generation).
*   **Imports:** `Property` model, `Review` model, `errorHandler` elements.
*   **Exports:** `suggestPrice`, `chatProperty`.
*   **Functions:** `parseJSON`, `getGroqChatResponse`, `suggestPrice`, `chatProperty`.
*   **Used By:** `ai.js` router, `properties.js` router.

#### controllers/authController.js
*   **Purpose:** Handles signup, logins, cookies, profile modifications, and session tracking.
*   **Why it exists:** Controls access and updates user profiles.
*   **Imports:** `User` model, `errorHandler` middleware, `jwt` utilities.
*   **Exports:** `signup`, `login`, `logout`, `getMe`, `updateProfile`.
*   **Functions:** `signup`, `login`, `logout`, `getMe`, `updateProfile`.
*   **Used By:** `auth.js` router.

#### controllers/bookingController.js
*   **Purpose:** Coordinates the rental lifecycle (requests, approvals, cancellations).
*   **Why it exists:** Manages booking statuses and updates property availability.
*   **Imports:** `Booking` model, `Property` model, `errorHandler` middleware.
*   **Exports:** `createBooking`, `getMyBookings`, `getOwnerRequests`, `updateBookingStatus`, `getBooking`, `cancelBooking`.
*   **Functions:** `createBooking`, `getMyBookings`, `getOwnerRequests`, `updateBookingStatus`, `getBooking`, `cancelBooking`.
*   **Used By:** `bookings.js` router.

#### controllers/ownerController.js
*   **Purpose:** Generates business statistics and performance charts for property owners.
*   **Why it exists:** Provides analytics on owner listings, bookings, and review scores.
*   **Imports:** `Property` model, `Booking` model, `errorHandler` middleware.
*   **Exports:** `getAnalytics`.
*   **Functions:** `getAnalytics`.
*   **Used By:** `owner.js` router.

#### controllers/propertyController.js
*   **Purpose:** Manages CRUD operations for property listings, search filters, and page selections.
*   **Why it exists:** The main data engine for adding, updating, and filtering properties.
*   **Imports:** `Property` model, `errorHandler` middleware.
*   **Exports:** `getProperties`, `getProperty`, `createProperty`, `updateProperty`, `deleteProperty`, `getMyProperties`.
*   **Functions:** `getProperties`, `getProperty`, `createProperty`, `updateProperty`, `deleteProperty`, `getMyProperties`.
*   **Used By:** `properties.js` router.

#### controllers/reviewController.js
*   **Purpose:** Handles review generation, deletions, and verification checks.
*   **Why it exists:** Manages tenant feedback and updates average property ratings.
*   **Imports:** `Review` model, `Booking` model, `Property` model, `mongoose`, `errorHandler` middleware.
*   **Exports:** `getPropertyReviews`, `createReview`, `deleteReview`, `canReview`.
*   **Functions:** `getPropertyReviews`, `createReview`, `deleteReview`, `canReview`.
*   **Used By:** `reviews.js` router.

#### controllers/uploadController.js
*   **Purpose:** Manages the storage lifecycle of images on Cloudinary.
*   **Why it exists:** Coordinates remote image storage, uploads, and deletions.
*   **Imports:** `cloudinary` configurations, `errorHandler` middleware.
*   **Exports:** `uploadImage`, `uploadMultipleImages`, `deleteImage`.
*   **Functions:** `uploadImage`, `uploadMultipleImages`, `deleteImage`.
*   **Used By:** `upload.js` router.

#### middleware/auth.js
*   **Purpose:** Validates request sessions and checks role-based permissions.
*   **Why it exists:** Core gateway for route protection.
*   **Imports:** `jsonwebtoken`, `User` model, `errorHandler` middleware.
*   **Exports:** `protect`, `authorize`.
*   **Functions:** `protect`, `authorize`.
*   **Used By:** All protected routes.

#### middleware/errorHandler.js
*   **Purpose:** Captures exceptions, standardizes errors, and handles application warnings.
*   **Why it exists:** Standardizes operational error codes and keeps production servers stable.
*   **Exports:** `AppError` class, `asyncHandler` wrapper, `notFound` status loader, `errorHandler` middleware dispatcher.
*   **Classes:** `AppError` (extends `Error`).
*   **Functions:** `asyncHandler`, `notFound`, `errorHandler`.
*   **Used By:** Core controllers and middlewares.

#### middleware/validation.js
*   **Purpose:** Enforces input requirements and checks data formats.
*   **Why it exists:** Standardizes fields and sanitizes input data.
*   **Imports:** `express-validator` utilities, `errorHandler` middleware.
*   **Exports:** Validation arrays (`validateSignup`, `validateLogin`, `validateProperty`, etc.) and `validate` checking middleware.
*   **Functions:** `validate`.
*   **Used By:** API routers.

#### models/Booking.js
*   **Purpose:** Mongoose schema defining rental requests and booking states.
*   **Why it exists:** Declares data types, indices, and validation states for rental transactions.
*   **Imports:** `mongoose`.
*   **Exports:** `Booking` model.
*   **Used By:** Booking controllers.

#### models/Property.js
*   **Purpose:** Mongoose schema defining property listings.
*   **Why it exists:** Sets limits and types for rents, locations, bedrooms, and ratings.
*   **Imports:** `mongoose`.
*   **Exports:** `Property` model.
*   **Used By:** Property controllers.

#### models/Review.js
*   **Purpose:** Mongoose schema defining reviews.
*   **Why it exists:** Updates listing ratings automatically whenever reviews are saved or deleted.
*   **Imports:** `mongoose`.
*   **Exports:** `Review` model.
*   **Used By:** Review controllers.

#### models/User.js
*   **Purpose:** Mongoose schema defining user accounts.
*   **Why it exists:** Hashes user passwords automatically using bcryptjs hooks.
*   **Imports:** `mongoose`, `bcryptjs`.
*   **Exports:** `User` model.
*   **Used By:** Authentication controllers.

#### routes/ai.js, auth.js, bookings.js, owner.js, properties.js, reviews.js, upload.js
*   **Purpose:** Configure HTTP routes and map URLs to controllers.
*   **Why they exist:** Entry point mapping routing rules.
*   **Imports:** `express`, controllers, authentication gateways.
*   **Exports:** Express router.
*   **Used By:** `server.js` bootstrapping.

#### utils/jwt.js
*   **Purpose:** Utility for signing and sending JWTs.
*   **Why it exists:** Sets token credentials and cookie profiles.
*   **Imports:** `jsonwebtoken`.
*   **Exports:** `generateToken`, `sendTokenResponse`.
*   **Used By:** Authentication controllers.

---

### Frontend Files

#### main.jsx
*   **Purpose:** Launches React on the client and configures top-level providers.
*   **Why it exists:** Entry script loading routers, contexts, and global style templates.
*   **Imports:** `React`, `ReactDOM`, `BrowserRouter`, `Toaster`, `App`, `AuthProvider`, `index.css`.
*   **Used By:** `index.html`.

#### App.jsx
*   **Purpose:** Coordinates pages, layouts, and route security policies.
*   **Why it exists:** Sets route parameters and locks pages behind role-checking guards.
*   **Imports:** `Routes`, `Route`, `Navigate`, `useAuth`, `Navbar`, pages, `LoadingSpinner`.
*   **Functions:** `PrivateRoute`, `OwnerRoute`, `TenantRoute`, `GuestRoute`.
*   **Used By:** `main.jsx`.

#### index.css
*   **Purpose:** Sets application styles and UI themes.
*   **Why it exists:** Imports custom font faces and sets base Tailwind elements.
*   **Used By:** `main.jsx`.

#### context/AuthContext.jsx
*   **Purpose:** Provides a global React context for user sessions.
*   **Why it exists:** Keeps auth statuses and roles consistent across all views.
*   **Imports:** React hooks, `api` client, `react-hot-toast`.
*   **Exports:** `AuthProvider` provider, `useAuth` hook.
*   **Functions:** `verifyAuth`, `login`, `signup`, `logout`, `useAuth`.
*   **Used By:** Throughout the frontend.

#### utils/api.js
*   **Purpose:** Configures the Axios HTTP client.
*   **Why it exists:** Automatically appends JWTs to headers and handles 401 login redirects.
*   **Imports:** `axios`.
*   **Exports:** Axios instance.
*   **Used By:** Page elements and API endpoints.

#### components/
*   **BookingStatusBadge.jsx:** Purpose: Displays styled badges based on request status (Pending, Approved, Rejected). Used By: Dashboards.
*   **ImageUpload.jsx:** Purpose: Multi-image selector (max 5) showing preview thumbnails. Used By: Property creation form.
*   **LoadingSpinner.jsx:** Purpose: Renders standard loader designs during async tasks. Used By: Page loaders, button triggers.
*   **Navbar.jsx:** Purpose: Standard header displaying navigation paths according to active user roles. Used By: App layouts.
*   **Pagination.jsx:** Purpose: Responsive page selector links. Used By: Search lists.
*   **PropertyCard.jsx:** Purpose: Summary cards displaying previews of listed houses. Used By: Main grid views.
*   **PropertyForm.jsx:** Purpose: Input validators and form handlers for property creations or edits. Used By: Management views.
*   **StarRating.jsx:** Purpose: Utility mapping feedback scores to filled star shapes. Used By: Dashboards, listing pages.

#### pages/
*   **CreateProperty.jsx:** Wrapper mounting `PropertyForm` inside listing layouts.
*   **EditProperty.jsx:** Validates ownership and pre-loads listing schemas before launching `PropertyForm`.
*   **Home.jsx:** Main query page supporting searches, pricing bounds, type filters, and page selections.
*   **Login.jsx:** User validation panel displaying demo login credentials.
*   **OwnerDashboard.jsx:** Owner administrative panel displaying listing statistics, booking request managers, and reviews charts.
*   **PropertyDetail.jsx:** Listing overview mapping RAG chat assistants, booking request panels, and user feedback listings.
*   **Signup.jsx:** Account creator supporting role toggles (Tenants vs Owners).
*   **TenantDashboard.jsx:** Tenant booking history overview listing status tracking panels and review triggers.

---
*End of notes document.*
