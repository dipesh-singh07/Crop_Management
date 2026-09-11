# 🌱 Smart Crop Management System — Backend & Web App

A production-structured, beginner-friendly Node.js/Express and MongoDB backend for farmers to digitally manage crops, track field operations, monitor harvests, and forecast yields and profits.

Built using the clean layered architecture from the **Blinkit Clone**:
```
Client ──► Router ──► Middleware (Auth/Error) ──► Controller ──► Model ──► MongoDB Atlas
```

---

## 📁 Project Structure

```
Smart-Crop-Management/
├── config/
│   └── db.js                 # MongoDB Atlas connection singleton
├── models/
│   ├── User.js               # Farmer model with bcrypt password hashing hook
│   ├── Crop.js               # Crop lifecycle model with date validations & indexes
│   └── Activity.js           # Field activities (irrigation, fertilizer, pest control)
├── middleware/
│   ├── auth.js               # Dual-mode JWT verification (Cookies & Bearer Header)
│   └── errorHandler.js       # Centralized error handler for Mongoose & HTTP errors
├── controllers/
│   ├── authController.js     # Register, Login, Logout, getMe
│   ├── cropController.js     # Crop CRUD, search, filter, and yield estimator
│   ├── activityController.js # Activity logging, relational verification, and CRUD
│   └── dashboardController.js# Aggregations, status counts, and upcoming harvests
├── routers/
│   ├── authRouter.js         # /api/auth routes
│   ├── cropRouter.js         # /api/crops routes
│   ├── activityRouter.js     # /api/activities routes
│   ├── dashboardRouter.js    # /api/dashboard routes
│   └── viewRouter.js         # SSR Web Pages (EJS)
├── public/
│   ├── css/
│   │   └── style.css         # Modern, responsive agricultural styling
│   └── js/
│       └── main.js           # Client-side AJAX delete & yield estimator popup
├── views/
│   ├── partials/
│   │   ├── navbar.ejs        # Sticky top navigation
│   │   └── footer.ejs        # Global page footer
│   ├── login.ejs             # Farmer sign-in
│   ├── register.ejs          # Farmer account creation
│   ├── dashboard.ejs         # Farm overview, metrics & harvest calendar
│   ├── crops.ejs             # Crop inventory table with search & filter
│   ├── addCrop.ejs           # Sowing date, harvest date & stretch goal inputs
│   ├── editCrop.ejs          # Crop details updater
│   └── activities.ejs        # Operations logbook and quick-logging form
├── utils/
│   └── calculator.js         # Stretch goal yield, revenue, and profit calculator
├── .env                      # Local environment configuration
├── .env.example              # Environment variables template
├── .gitignore                # Git exclusion rules
├── package.json              # Project dependencies and npm scripts
├── README.md                 # Complete documentation
└── server.js                 # Application bootstrap and middleware mounting only
```

---

## 🚀 Quick Setup & Running Locally

### 1. Prerequisites
- Node.js (v18.x or higher recommended)
- MongoDB Atlas account with connection string

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create or edit `.env` in the root directory:
```env
PORT=8000
NODE_ENV=development
MONGO_URI=mongodb+srv://dipeshnrsinghraj_db_user:<password>@cluster0.ygkjgtc.mongodb.net/crop_management?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=your_jwt_secret_key_change_in_production
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7
```
> **Note:** Replace `<password>` with your actual MongoDB Atlas database user password.

### 4. Run the Application
For development with automatic file reload:
```bash
npm run dev
```

For standard production execution:
```bash
npm start
```

Open your browser at:
`http://localhost:8000`

---

## 📮 Complete Postman Testing Guide

Follow this sequence in Postman to test every backend feature:

### Step 1: Register Farmer
- **Method:** `POST`
- **URL:** `http://localhost:8000/api/auth/register`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
  ```json
  {
    "name": "Ramesh Kumar",
    "email": "ramesh@farm.com",
    "password": "password123"
  }
  ```
- **Expected Status:** `201 Created`
- **Copy:** Copy the `token` from the JSON response for subsequent requests.

---

### Step 2: Login Farmer
- **Method:** `POST`
- **URL:** `http://localhost:8000/api/auth/login`
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "ramesh@farm.com",
    "password": "password123"
  }
  ```
- **Expected Status:** `200 OK`
- Sets HTTP-Only cookie `token` and returns token in response.

---

### Step 3: Create a Crop
- **Method:** `POST`
- **URL:** `http://localhost:8000/api/crops`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <YOUR_TOKEN>`
- **Body:**
  ```json
  {
    "name": "Basmati Rice",
    "landArea": 4.5,
    "sowingDate": "2026-06-15",
    "expectedHarvestDate": "2026-10-20",
    "status": "growing",
    "estimatedYieldPerUnit": 22,
    "estimatedPricePerUnit": 3200
  }
  ```
- **Expected Status:** `201 Created`
- **Copy:** Save the returned `_id` as `CROP_ID`.

---

### Step 4: Get All Crops
- **Method:** `GET`
- **URL:** `http://localhost:8000/api/crops`
- **Headers:** `Authorization: Bearer <YOUR_TOKEN>`
- **Expected Status:** `200 OK`

---

### Step 5: Get Single Crop Details
- **Method:** `GET`
- **URL:** `http://localhost:8000/api/crops/<CROP_ID>`
- **Headers:** `Authorization: Bearer <YOUR_TOKEN>`
- **Expected Status:** `200 OK`

---

### Step 6: Update Crop
- **Method:** `PUT`
- **URL:** `http://localhost:8000/api/crops/<CROP_ID>`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <YOUR_TOKEN>`
- **Body:**
  ```json
  {
    "status": "ready"
  }
  ```
- **Expected Status:** `200 OK`

---

### Step 7: Filter & Search Crops
- **Status Filter:** `GET http://localhost:8000/api/crops?status=ready`
- **Name Search:** `GET http://localhost:8000/api/crops?search=rice`
- **Combined:** `GET http://localhost:8000/api/crops?status=ready&search=rice`
- **Expected Status:** `200 OK`

---

### Step 8: Log a Farming Activity
- **Method:** `POST`
- **URL:** `http://localhost:8000/api/activities`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <YOUR_TOKEN>`
- **Body:**
  ```json
  {
    "crop": "<CROP_ID>",
    "type": "fertilizer",
    "description": "Applied 50kg Urea in Field Sector B",
    "quantity": 50,
    "cost": 1500,
    "date": "2026-07-10"
  }
  ```
- **Expected Status:** `201 Created`
- **Copy:** Save the returned `_id` as `ACTIVITY_ID`.

---

### Step 9: Get Activities
- **All activities:** `GET http://localhost:8000/api/activities`
- **Filter by crop:** `GET http://localhost:8000/api/activities?cropId=<CROP_ID>`
- **Filter by type:** `GET http://localhost:8000/api/activities?type=fertilizer`
- **Expected Status:** `200 OK`

---

### Step 10: View Dashboard Summary
- **Method:** `GET`
- **URL:** `http://localhost:8000/api/dashboard`
- **Headers:** `Authorization: Bearer <YOUR_TOKEN>`
- **Expected Status:** `200 OK`
- Returns total crops, crops grouped by status, upcoming harvests, and recent activity feed.

---

### Step 11: Calculate Yield & Profit Estimate (Stretch Goal)
- **Method:** `GET`
- **URL:** `http://localhost:8000/api/crops/<CROP_ID>/estimate`
- **Headers:** `Authorization: Bearer <YOUR_TOKEN>`
- **Expected Status:** `200 OK`
- Computes:
  - `totalYield` = 4.5 * 22 = 99 units
  - `estimatedRevenue` = 99 * 3200 = ₹316,800
  - `totalExpenses` = ₹1,500
  - `estimatedProfit` = ₹315,300

---

### Step 12: Delete Activity
- **Method:** `DELETE`
- **URL:** `http://localhost:8000/api/activities/<ACTIVITY_ID>`
- **Headers:** `Authorization: Bearer <YOUR_TOKEN>`
- **Expected Status:** `200 OK`

---

### Step 13: Delete Crop (Cascade Deletion)
- **Method:** `DELETE`
- **URL:** `http://localhost:8000/api/crops/<CROP_ID>`
- **Headers:** `Authorization: Bearer <YOUR_TOKEN>`
- **Expected Status:** `200 OK`
- Automatically cleans up any remaining activity logs linked to this crop.

---

### Step 14: Logout
- **Method:** `POST`
- **URL:** `http://localhost:8000/api/auth/logout`
- **Expected Status:** `200 OK` (Cookie cleared)

---

### Step 15: Testing Unauthorized Access
Try calling any protected endpoint without the `Authorization` header and without cookies:
- **Request:** `GET http://localhost:8000/api/crops`
- **Expected Status:** `401 Unauthorized`
- **Response:**
  ```json
  {
    "success": false,
    "message": "Access denied. Please log in to access this resource."
  }
  ```

---

## 🌐 Production Deployment Architecture

```
GitHub Repository (main branch)
        │
        ▼ (Auto-deploy on push)
Render Web Service (Node.js runtime)
        │
        ├── Build Command: npm install
        ├── Start Command: node server.js
        │
        ▼
MongoDB Atlas Cloud Cluster
```

### Deploying to Render in 5 Steps:

1. **Push Code to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "feat: complete smart crop management backend and web app"
   git remote add origin https://github.com/<your-username>/crop-management.git
   git branch -M main
   git push -u origin main
   ```

2. **Create New Web Service on Render**:
   - Log in to [Render.com](https://render.com).
   - Click **New +** ➔ **Web Service**.
   - Connect your GitHub repository.

3. **Configure Service Settings**:
   - **Name:** `smart-crop-management`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Plan:** `Free`

4. **Add Environment Variables in Render Dashboard**:
   Go to the **Environment** tab on your Render service and add:
   - `NODE_ENV`: `production`
   - `PORT`: `10000` (or leave default, Render sets PORT automatically)
   - `MONGO_URI`: `mongodb+srv://dipeshnrsinghraj_db_user:<password>@cluster0.ygkjgtc.mongodb.net/crop_management?retryWrites=true&w=majority&appName=Cluster0`
   - `JWT_SECRET`: `render_production_secure_jwt_secret_998822`
   - `JWT_EXPIRE`: `7d`
   - `JWT_COOKIE_EXPIRE`: `7`

5. **Deploy**:
   - Click **Deploy Web Service**.
   - Render pulls the repository, runs `npm install`, launches `node server.js`, and connects to your MongoDB Atlas cluster.
   - Any future git push to the `main` branch will automatically trigger a zero-downtime redeployment!
# Crop_Management
