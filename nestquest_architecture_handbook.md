# NestQuest Architecture & Implementation Handbook 📘
*An academic reference guide explaining the design, communication flows, data lifecycle, and security models of the NestQuest Property Rental Booking Platform.*

---

## 1. Backend Architecture

The backend of NestQuest is a stateless, production-ready REST API built with Node.js and Express.js, using Mongoose as the Object Data Modeling (ODM) layer for MongoDB.

```
+-----------------------------------------------------------------------+
|                            BACKEND SERVICES                           |
|                                                                       |
|   +------------------+     +------------------+     +-------------+   |
|   |  HTTP Web Entry  | --> | Morgan & Helmet  | --> | Rate Limiter|   |
|   |   (server.js)    |     |  (Security/Logs) |     |  (IP Limit) |   |
|   +------------------+     +------------------+     +------+------+   |
|                                                            |          |
|   +------------------+     +------------------+            |          |
|   |   Controllers    | <-- |  Route Handlers  | <----------+          |
|   | (Business Logic) |     |  (/api/reviews)  |                       |
|   +--------+---------+     +--------+---------+                       |
|            |                        |                                 |
|            | (Queries)              v (Optional Checks)               |
|            v                  +-----+-------------+                   |
|   +--------+---------+        | Middleware Checks |                   |
|   | MongoDB Database |        | - JWT Validation  |                   |
|   |  (via Mongoose)  |        | - Input Schema    |                   |
|   +------------------+        +-------------------+                   |
+-----------------------------------------------------------------------+
```

### Server Startup & Entry Point
The entry point is [server.js](file:///p:/rental-system/backend/server.js). Its role is to bootstrap the application:
1. **Environment Initialization:** Loads `.env` configurations using `dotenv.config()`.
2. **Framework Setup:** Instantiates the Express application instance (`app`).
3. **Middleware Pipeline Attachment:** Registers global cross-cutting middlewares:
    *   **Helmet:** Secure HTTP headers protecting against common vulnerabilities.
    *   **Morgan:** Dev logging capturing HTTP methods, response times, and statuses.
    *   **CORS:** Cross-Origin Resource Sharing settings restricting access to `CLIENT_URL`.
    *   **Express JSON/URLEncoded Parsers:** Parses raw body streams into structured JSON objects (with size limits capped at 10MB to block overflow payloads).
    *   **Cookie Parser:** Extracts cookie values for authentication.
    *   **Rate Limiter:** Capped at 1,000 requests (production) or 5,000 requests (development) per 15 minutes per IP address.
4. **Router Mounting:** Binds router objects to their respective URI endpoints (e.g. `/api/auth`, `/api/properties`).
5. **Exception Boundary Catching:** Declares a 404 fallback route handler (`notFound`) and a global error handling middleware (`errorHandler`).
6. **Database Connection:** Attempts Mongoose TCP connection to `MONGO_URI`. If successful, it invokes `app.listen(PORT)` to start serving requests. On connection failure, it terminates the process (`process.exit(1)`).

### Route Dispatching
NestQuest divides routing into resource-based folders under `backend/routes/`. Each route configures:
1. **URI Path Pattern:** Declares the access endpoints.
2. **Access Control Middleware:** Uses `protect` to check for active sessions and `authorize('role')` to restrict endpoint access.
3. **Input Validation Chain:** Inserts specific validation rules (e.g. `validateSignup`) to check data formats before controllers run.
4. **Target Controller Callback:** Routes execution to the controller logic.

```
Incoming Request 
   │
   ├──> [CORS / Helmet Checks]
   │
   ├──> [Rate Limiter Verification]
   │
   ├──> [Route Matching] (e.g. POST /api/properties)
   │
   ├──> [Authentication Middleware] (protects route, extracts JWT)
   │
   ├──> [Authorization Check] (verifies role matches 'owner')
   │
   ├──> [Validator Chains] (checks that title, rent, and locations are valid)
   │
   └──> [Property Controller Callback] (executes business logic)
```

### Controllers & External Service Integration
Controllers isolate business logic and act as managers between models, external utilities, and clients:
*   **Decoupled Operation:** Controllers read requests (`req.body`, `req.params`, `req.query`), coordinate database tasks, and return standard JSON formats.
*   **Groq AI Service Interface:** Configured in `backend/controllers/aiController.js`. It communicates via HTTPS fetch calls to `GROQ_API_URL`, utilizing the fast `llama-3.3-70b-versatile` model. It handles RAG processes by gathering local listings and past reviews to augment prompt structures.
*   **Cloudinary Storage Interface:** Configured in `backend/config/cloudinary.js`. Uses the Multer Cloudinary storage engine. Images are sent directly from the client to the server, routed to Cloudinary, and saved with dimensions optimized for performance (transformed to a maximum width of 1200px and height of 800px).

### Middleware Framework
Middlewares intercept requests in a sequential pipeline:
1. **Security Interceptors:** Helmet, CORS, and Express rate-limiters.
2. **Parsers:** JSON body parsers and cookie parsers.
3. **Session Interceptors:** Token decoding and request mapping (`req.user = user`).
4. **Validators:** Validation logic utilizing `express-validator`.
5. **Errors:** Error processors handling formatting and log reporting.

### Centralized Error Handling Pipeline
The error handling flow in [errorHandler.js](file:///p:/rental-system/backend/middleware/errorHandler.js) is designed to be highly reliable:
*   **AppError (Custom Class):** Inherits from `Error`. It adds a `statusCode`, classifies errors as operational (failed database lookups, invalid credentials), and captures stack traces.
*   **Async Handler Wrapper (`asyncHandler`):** An async utility that wraps controller actions. It catches errors inside async operations and routes them to the next handler (`next(error)`) automatically, eliminating `try/catch` code bloat.
*   **Dynamic Response Generator:**
    *   **Development Mode:** Returns full trace details, original errors, message details, and JSON formatting.
    *   **Production Mode:** Hides details for unexpected exceptions (returning a generic *"Something went wrong"* message) but returns user-friendly details for operational errors.
    *   **Mongoose Handlers:** Converts raw MongoDB duplicate keys (11000), cast validations (invalid ObjectIds), and schema constraints into standard user-facing alerts.
    *   **JWT Handlers:** Catches expired or corrupt tokens and returns standard `401 Unauthorized` responses.

### End-to-End API Execution Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client Browser (React)
    participant Server as Express Server (server.js)
    participant Auth as Auth Middleware (auth.js)
    participant Validator as Input Validator (validation.js)
    participant Ctrl as AI Controller (aiController.js)
    participant DB as MongoDB (Mongoose)
    participant Groq as Groq AI Engine (External)

    Client->>Server: POST /api/properties/:id/chat (with JWT Cookie + JSON Question)
    Note over Server: Security checks: CORS check, rate checking, header additions
    Server->>Auth: protect()
    Note over Auth: Verify Token signature
    Auth->>DB: User.findById(decodedId)
    DB-->>Auth: User Record
    Auth-->>Server: Next() - User attached to request
    Server->>Validator: validateQuestion
    Note over Validator: Verify body fields are not empty
    Validator-->>Server: Next()
    Server->>Ctrl: chatProperty(req, res)
    Ctrl->>DB: Property.findById(propertyId)
    DB-->>Ctrl: Property Details Document
    Ctrl->>DB: Review.find({ propertyId }).limit(5)
    DB-->>Ctrl: Array of 5 Guest Review Documents
    Note over Ctrl: RAG Step: Augment system prompt with Property Details & Reviews
    Ctrl->>Groq: Fetch /chat/completions (Prompt + Context + Question)
    Groq-->>Ctrl: JSON Choice (Generated Text Answer)
    Ctrl-->>Client: 200 OK { success: true, data: { answer } }
```

---

## 2. Frontend Architecture

The frontend is a single-page React 18 application built with Vite and Tailwind CSS.

```
                             +-----------------------+
                             |       App.jsx         |
                             |  (App Routing Engine) |
                             +-----------+-----------+
                                         |
                                         v
                      +------------------+------------------+
                      |                                     |
                      v                                     v
            +---------+---------+                 +---------+---------+
            |   Private Guard   |                 |    Guest Guard    |
            | (Logged-In Users) |                 | (Unauthenticated) |
            +---------+---------+                 +---------+---------+
                      |                                     |
             +--------+--------+                            |
             |                 |                            v
             v                 v                  +---------+---------+
      [Tenant Route]    [Owner Route]             |    Login Page     |
      (Dashboard View)  (Dashboard View)          |   Signup Page     |
                                                  +-------------------+
```

### Components & Composition
Components are modularized based on responsibility:
*   **Layout Component (`Navbar.jsx`):** Renders navigation controls dynamically based on the current user's role (Tenant, Owner, or Guest).
*   **Form Controllers (`PropertyForm.jsx`, `ImageUpload.jsx`):** Coordinate data updates and handle media uploads using dynamic drop-zones.
*   **UI Components (`PropertyCard.jsx`, `StarRating.jsx`, `BookingStatusBadge.jsx`):** Render listings and user options, using props for clean reusability.

### Routing System & Route Guard Layout
We use **React Router v6** in [App.jsx](file:///p:/rental-system/frontend/src/App.jsx) to map routes to page views:
*   **BrowserRouter Wrapper:** Placed at the root of the app ([main.jsx](file:///p:/rental-system/frontend/src/main.jsx)) to listen to URL transitions.
*   **Guard Interceptors:** Route guards check the user's role before rendering views:
    *   `PrivateRoute`: Restricts page access to authenticated sessions.
    *   `OwnerRoute`: Restricts page access to users with the `owner` role.
    *   `TenantRoute`: Restricts page access to users with the `tenant` role.
    *   `GuestRoute`: Redirects logged-in users away from authentication views (Login, Signup) to their respective role dashboards.

### State Management & React Context API
Global states are isolated from components to prevent sync issues:
*   **AuthContext (`AuthContext.jsx`):** Stores user sessions, auth status (`isAuthenticated`), user roles, loading animations, and authentication actions (`login`, `signup`, `logout`).
*   **Local State (`useState`):** Manages local page elements (e.g. active menu options, page ranges, filter options, active tabs).

### custom Hooks
*   `useAuth`: Simplifies importing authentication states by wrapping React's `useContext(AuthContext)` directly:
    ```javascript
    const { user, isOwner, logout } = useAuth();
    ```

### Communication Layer (Axios Config & Interceptors)
Configured in [api.js](file:///p:/rental-system/frontend/src/utils/api.js), our communications layer manages API calls:
*   **Base URL Config:** Defaults to `VITE_API_URL` or fallback localhost paths.
*   **Credentials Option:** Includes `withCredentials: true` to ensure browsers attach cookie values to requests.
*   **Request Interceptor:** Automatically appends JWTs from localStorage to the `Authorization` header on outgoing requests.
*   **Response Interceptor:** Intercepts incoming responses. If the API returns an HTTP `401 Unauthorized` status (indicating expired tokens), the client automatically purges its authentication cache and redirects the user to the login screen.

### Forms & Interactive State Lifecycle
Forms use controlled components to bind input fields directly to local state variables.
1. **User Action:** The user updates input values.
2. **State Sync:** React updates component states and clears validation error flags.
3. **Execution Trigger:** Submitting forms invokes validation functions.
4. **Feedback Output:** Validation failures update the UI with error alerts. If validation passes, the form fires API calls, updates loading states, and redirects the user upon completion.

### Rendering, Lifecycles, and Async Loading Flows
The diagram below shows the rendering lifecycle of property searches on the client:

```mermaid
graph TD
    A[Initial Page Mount] --> B[Show LoadingSpinner]
    B --> C[Fetch /api/properties?page=1 via Axios]
    C --> D{API Request Success?}
    D -- Yes --> E[Save list state & pagination variables]
    E --> F[Map PropertyCard lists onto responsive grids]
    E --> G[Render Pagination controls]
    D -- No --> H[Show blank states and notify via Toast alerts]
    H --> I[End loading state]
    F --> I
```

---

## 3. Database Architecture

NestQuest uses MongoDB, a NoSQL document database, configured with Mongoose for structured schema enforcement and model interactions.

```
                              +---------------------------------------+
                              |         NESTQUEST DATABASE            |
                              |              (MongoDB)                |
                              +------------------+--------------------+
                                                 |
         +------------------------+--------------+-----------+------------------------+
         |                        |                          |                        |
         v                        v                          v                        v
+--------+--------+      +--------+--------+        +--------+--------+      +--------+--------+
| Users          |      | Properties      |        | Bookings        |      | Reviews         |
| Collection     |      | Collection      |        | Collection      |      | Collection      |
+----------------+      +--------+--------+        +--------+--------+      +----------------+
                                 ^                          ^                        ^
                                 |                          |                        |
                                 | (1:N Ref)                | (1:1 Ref)              | (1:N Ref)
                                 +--------------------------+------------------------+
```

### Why MongoDB?
1. **Flexible Property Listing Structures:** Property listings often have varying attributes (amenities, media lists, layout specifications). MongoDB's document-based storage handles this semi-structured data natively.
2. **Performance Scalability:** Read queries (searching and filtering listings) perform faster compared to relational databases because complex JOIN operations are eliminated.
3. **JavaScript Engine Alignment:** Node.js, Mongoose, and React handle JSON natively. MongoDB stores documents in BSON format, matching the frontend JavaScript patterns.

### Collections & Schemas

#### User Schema (`users`)
*   Stores user profiles, credentials, and roles.
*   *Key Fields:* `name` (String), `email` (String, unique, lowercase), `password` (String, select: false), `role` (Enum: `owner` or `tenant`), `avatar` (String).

```json
{
  "_id": "649a1b2c3d4e5f6a7b8c9d01",
  "name": "Jane Landowner",
  "email": "owner@demo.com",
  "role": "owner",
  "createdAt": "2026-06-29T10:00:00Z"
}
```

#### Property Schema (`properties`)
*   Stores listings and details.
*   *Key Fields:* `title` (String), `rent` (Number), `location` (String), `description` (String), `availability` (Boolean), `images` (Array), `ownerId` (ObjectId, ref: `User`), `bedrooms` (Number), `bathrooms` (Number), `propertyType` (Enum), `averageRating` (Number), `reviewCount` (Number).

```json
{
  "_id": "649b2c3d4e5f6a7b8c9d0102",
  "title": "Modern 2BHK in Indiranagar",
  "rent": 35000,
  "location": "Indiranagar, Bangalore, Karnataka",
  "availability": true,
  "ownerId": "649a1b2c3d4e5f6a7b8c9d01",
  "bedrooms": 2,
  "bathrooms": 2,
  "propertyType": "apartment",
  "averageRating": 4.5,
  "reviewCount": 1
}
```

#### Booking Schema (`bookings`)
*   Stores rental requests and booking states.
*   *Key Fields:* `propertyId` (ObjectId, ref: `Property`), `tenantId` (ObjectId, ref: `User`), `ownerId` (ObjectId, ref: `User`), `status` (Enum: `pending`, `approved`, `rejected`, `cancelled`, `completed`), `moveInDate` (Date), `duration` (Number).

```json
{
  "_id": "649c3d4e5f6a7b8c9d010203",
  "propertyId": "649b2c3d4e5f6a7b8c9d0102",
  "tenantId": "649a1b2c3d4e5f6a7b8c9d099",
  "ownerId": "649a1b2c3d4e5f6a7b8c9d01",
  "status": "approved",
  "moveInDate": "2026-07-01T00:00:00Z",
  "duration": 11
}
```

#### Review Schema (`reviews`)
*   Stores tenant reviews.
*   *Key Fields:* `propertyId` (ObjectId, ref: `Property`), `userId` (ObjectId, ref: `User`), `rating` (Number, 1 to 5), `comment` (String).

```json
{
  "_id": "649d4e5f6a7b8c9d01020304",
  "propertyId": "649b2c3d4e5f6a7b8c9d0102",
  "userId": "649a1b2c3d4e5f6a7b8c9d099",
  "rating": 5,
  "comment": "Super clean villa. Loved it!"
}
```

### Relationships & Population
The database structures relationships using MongoDB references (comparable to foreign keys):
*   **One-to-Many Relationships (User to Properties):** Each property document stores the owner's ID (`ownerId`) as a reference.
*   **One-to-Many Relationships (Property to Reviews):** Reviews reference the property ID (`propertyId`).
*   **Mongoose Population (`.populate()`):** Simplifies fetching referenced data by replacing reference IDs with their actual documents on read queries:
    ```javascript
    const booking = await Booking.findById(id).populate('propertyId tenantId');
    ```

### Indexing Strategies
To ensure queries remain fast as the application scales, the schemas configure database indexes:
1. **Compound Indexes:** Enforce data constraints. For example, `bookingSchema.index({ propertyId: 1, tenantId: 1 }, { unique: true })` restricts tenants to one active booking request per property.
2. **Search Indexes:** Enable text search. For example, `propertySchema.index({ location: 'text', title: 'text' })` supports case-insensitive text search.
3. **Range Indexes:** Optimize numeric sorting and filtering. For example, `propertySchema.index({ rent: 1 })` indexes prices, and `propertySchema.index({ ownerId: 1 })` speeds up owner-specific listing lookups.

### Lifecycle Hooks (Calculated Aggregations)
Mongoose middleware hooks handle complex, multi-document calculations:
*   **Aggregating Average Ratings on Review Creation:** When a review document is saved (`post('save')`), Mongoose triggers calculations to update the property's overall score:
    ```javascript
    reviewSchema.post('save', async function () {
      const stats = await mongoose.model('Review').aggregate([
        { $match: { propertyId: this.propertyId } },
        { $group: { _id: '$propertyId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } }
      ]);
      await mongoose.model('Property').findByIdAndUpdate(this.propertyId, {
        averageRating: Math.round(stats[0].avgRating * 10) / 10,
        reviewCount: stats[0].count,
      });
    });
    ```
*   **Recalculating Ratings on Review Deletion:** Similarly, `post('findOneAndDelete')` updates average ratings whenever a review is deleted.

---

## 4. Authentication, Session Management, and Security

Security is configured across both the backend server and frontend client.

```
       [Client Browser]                 [Express API Gateway]                 [MongoDB Database]
              |                                   |                                    |
              | --- 1. POST /login -------------->|                                    |
              |     (email + password)            | --- 2. Query user (+password) ---->|
              |                                   |<-- 3. Return hashed record --------|
              |                                   |                                    |
              |                                   | --- 4. Bcrypt check comparison     |
              |                                   | --- 5. Generate Signed JWT token   |
              |                                   |                                    |
              |<-- 6. Set HTTP-Only Cookie -------|                                    |
              |    & Return JWT token JSON -------|                                    |
              |                                   |                                    |
              | --- 7. Subsequent APIs ---------->|                                    |
              |     (Auth Header: Bearer Token)   | --- 8. Decode & authorize role --->|
```

### Hashed Password Storage
Passwords are encrypted before they are stored in the database:
*   **Bcrypt Encryption:** Schema hook `pre('save')` intercepts the save flow, generates secure salt values, hashes passwords, and saves the hashed value.
*   **Salt Work Factor:** Set to 12 rounds to block brute force dictionary attacks.
*   **Credential Isolation:** The user schema excludes passwords by default (`select: false`), preventing password hashes from being leaked in standard database queries.

### Session Lifecycle Management
We implement a hybrid approach for session tracking:
*   **Dual Token Delivery System:** Successful authentication returns tokens in two ways:
    1.  **JSON Payload:** Returned in response bodies for local storage access.
    2.  **HTTP-Only Cookie:** Set in response headers to block cross-site scripting (XSS) scripts from accessing tokens.
*   **Client Header Insertion:** Axios automatically attaches JWTs to requests:
    ```javascript
    config.headers.Authorization = `Bearer ${token}`;
    ```
*   **Session Verification & Token Expiration:** Tokens are configured with an expiration window (`JWT_EXPIRES_IN=7d`). When tokens expire, the API denies requests, requiring a fresh login.
*   **Session Termination (Logout):** The logout route clears the token cookie on the server, while the client clears the token from its local cache.

### Route Protection Middleware
The `protect` middleware secures routes by checking for valid sessions:
1. **Extraction:** Checks the `Authorization` header for Bearer tokens or inspects request cookies for token values.
2. **Signature Verification:** Decodes signatures using `JWT_SECRET`. If verification fails, the middleware returns `401 Unauthorized` responses.
3. **Database Check:** Verifies the user still exists in the database. If successful, it attaches the user profile (`req.user`) to the request object.

### Role Authorization Midstream
The `authorize` middleware manages route access permissions:
*   Checks permissions after authentication verifies the user's role.
*   Blocks unauthorized operations:
    *   *Tenants* are restricted from editing listings or viewing owner analytics.
    *   *Owners* are restricted from booking properties or leaving reviews.

### Critical Security Protections
*   **Brute-Force & DDoS Mitigation:** Rate limiters restrict user IPs to 100 requests per 15-minute window for all `/api/` endpoints.
*   **HTTP Header Security (Helmet):** Configures security headers to block cross-site scripting (XSS) and clickjacking attacks.
*   **CORS (Cross-Origin Resource Sharing):** Restricts API access exclusively to the client's domain address.
*   **Input Sanitization:** Uses `express-validator` to sanitize user input and prevent NoSQL Injection exploits.

---
*End of Reference Guide. Save this document in your workspace root for structural lookups during development.*
