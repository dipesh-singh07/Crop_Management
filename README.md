# 🌱 Smart Crop Management System

A full-stack Node.js, Express, MongoDB, and EJS web application for farmers to plan crop cycles, manage field activities, monitor expenses vs budgets, estimate yields and profits, and check weather-based field insights.

Built with the clean layered MVC architecture:
```
Client ──► Router ──► Middleware (Auth / Error) ──► Controller ──► Model ──► MongoDB
```

---

## ✨ Features

### 1. Farmer Authentication & Tenant Isolation
- **Registration & Login:** Password hashing with `bcryptjs` and stateless JWT sessions stored in HTTP-only cookies (`SameSite=lax`) or `Authorization: Bearer <token>` headers.
- **Strict Data Isolation:** Every crop, activity, plan, and expense query is scoped to `{ user: req.user.id }`.
- **Profile Preferences:** Supports saving farm location (for weather insights) and preferred land measurement unit (`acres`, `hectares`, `bigha`).

### 2. Smart Crop Planning & Agronomic Catalog (`/plan` & `/plan/:cropId`)
- **Reference Crop Knowledge Base:** Auto-seeds reference profiles (`Wheat`, `Rice (Paddy)`, `Maize (Corn)`, `Mustard`, `Potato`, `Tomato`) with season, suitable soil types, water requirements, seed rates, irrigation milestones, fertilizer schedules, and pest/disease watchlists.
- **Season & Soil Filtering:** Narrow down reference crops by season (`Rabi`, `Kharif`, `Zaid`, `Year-round`) and soil type.
- **Automated Schedule & Budget Generation:** Converts `acres`, `hectares`, or `bigha` to acre-equivalents, computes approximate seed requirements and harvest dates, and generates a customizable milestone activity checklist with estimated costs.
- **Interactive Plan Workspace:** Include/exclude milestones, adjust scheduled dates and estimated costs, mark tasks `completed` / `pending` / `skipped`, and inspect reference irrigation, fertilizer, and pest management schedules.
- *Note:* All catalog metrics are approximate reference baselines and carry explicit disclaimers; actual farm requirements depend on local climate, seed variety, and soil testing.

### 3. Crop Inventory & Yield/Profit Estimator (`/crops`)
- **Full Crop CRUD:** Add, search, filter (by status and season), edit, and delete crops (cascading deletion removes linked activities and expenses).
- **Growth Progress & Harvest Realization:** Tracks elapsed growth days, expected harvest window, and optional actual harvest date, realized yield, and selling price.
- **Yield & Profit Estimator Modal:** Calculates projected total yield, gross revenue, planned vs actual expenses, and projected/realized net profit.

### 4. Farming Activity Logbook (`/activities`)
- **9 Supported Activity Types:** `irrigation`, `fertilizer`, `pest-control`, `land-preparation`, `seed-treatment`, `sowing`, `weed-management`, `harvest`, and `other`.
- **Quick Status Updates:** Filter by crop, type, or status and mark pending tasks complete with one click (`PATCH /api/activities/:id/status`).

### 5. Farm Expense Ledger & Budget Variance (`/expenses`)
- **Categorized Expense Tracking:** Record actual outlays across `seeds`, `irrigation`, `fertilizer`, `labour`, `pest-control`, `machinery`, and `other`, optionally linked to a crop activity and receipt number.
- **Unified Cost Synchronization:** Automatically keeps `Activity.actualCost`, `Crop.totalActualCost`, and Dashboard totals synchronized without double-counting linked expenses and activities.

### 6. Farmer Dashboard & Live Weather Insights (`/dashboard`)
- **Summary KPIs & Visual Breakdowns:** Total crops and acre-equivalent area, active crops, pending/overdue tasks, planned budget vs actual spending, crop lifecycle progress bars, and category-wise budget comparison charts.
- **Upcoming Tasks & Harvests:** Highlights pending/overdue tasks due within 7 days and active crops nearing harvest.
- **Weather & Field Insights (`/api/weather`):** Integrates Open-Meteo (geocoding + 5-day forecast, no API key required) with 15-minute caching and operational field advisories. When external weather APIs are unreachable, the UI clearly reports unavailability rather than showing simulated weather data.

### 7. UI/UX & Accessibility
- **Persistent Dark Mode:** Theme toggle (`🌙 Dark` / `☀️ Light`) saved in `localStorage`.
- **Responsive Navigation:** Mobile hamburger menu, toast notifications, styled confirmation/estimate modals, and dedicated `404` and error pages.

---

## 🛠️ Technologies Used

- **Backend:** Node.js, Express.js (`^4.19.2`)
- **Database:** MongoDB & Mongoose (`^8.5.2`)
- **Templating / Frontend:** EJS (`^3.1.10`), Vanilla CSS (CSS variables + dark mode), Vanilla JavaScript
- **Authentication & Security:** `jsonwebtoken`, `bcryptjs`, `cookie-parser`
- **External API (Optional, Keyless):** [Open-Meteo](https://open-meteo.com/) Forecast & Geocoding APIs via native `fetch`
- **Environment Management:** `dotenv`

---

## 📁 Project Structure

```
cropManagement/
├── config/
│   └── db.js                   # MongoDB connection (primary + optional local fallback) & catalog seeding
├── controllers/
│   ├── authController.js       # Register, login, logout, profile lookup & preferences update
│   ├── cropController.js       # Crop CRUD, search/filter, yield & profit estimator
│   ├── activityController.js   # Activity CRUD, status toggling & crop cost sync
│   ├── expenseController.js    # Expense CRUD & synchronized crop/activity totals
│   ├── planController.js       # Catalog APIs, plan generation & budget variance calculation
│   ├── dashboardController.js  # Aggregated farm metrics, tasks, harvests & category costs
│   └── weatherController.js    # Farm location geocoding & live Open-Meteo forecast
├── middleware/
│   ├── auth.js                 # JWT verification (JSON 401 for /api/*, redirect for browser pages)
│   └── errorHandler.js         # Centralized JSON & HTML error handling
├── models/
│   ├── User.js                 # Farmer account, bcrypt hook & farmLocation/landUnit preferences
│   ├── Crop.js                 # Crop lifecycle, yield projections, actuals & cascade delete hook
│   ├── CropCatalog.js          # Agronomic reference knowledge schema
│   ├── Activity.js             # Scheduled & executed field tasks
│   └── Expense.js              # Actual financial transactions linked to crops/activities
├── routers/
│   ├── authRouter.js           # /api/auth routes
│   ├── cropRouter.js           # /api/crops routes
│   ├── activityRouter.js       # /api/activities routes
│   ├── expenseRouter.js        # /api/expenses routes
│   ├── planRouter.js           # /api/plans routes
│   ├── dashboardRouter.js      # /api/dashboard routes
│   ├── weatherRouter.js        # /api/weather routes
│   └── viewRouter.js           # SSR EJS web routes
├── utils/
│   ├── calculator.js           # Unit conversions, profit estimator & unified budget synchronization
│   ├── cropCatalogData.js      # Reference dataset for 6 major crops
│   └── weatherService.js       # Open-Meteo client with caching, timeouts & offline fallback
├── public/
│   ├── css/style.css           # Light & dark theme styling, responsive grid, modals, toasts
│   └── js/main.js              # Client interactions, modals, toasts, theme toggle & weather loader
├── views/
│   ├── partials/               # navbar.ejs & footer.ejs
│   ├── dashboard.ejs           # Main command center
│   ├── crops.ejs               # Crop inventory & filters
│   ├── addCrop.ejs             # Add custom crop form
│   ├── editCrop.ejs            # Edit crop & actual harvest form
│   ├── plan.ejs                # Smart crop planner & live catalog preview
│   ├── planDetail.ejs          # Crop plan workspace, checklist, budget & reference schedules
│   ├── activities.ejs          # Activity logbook
│   ├── expenses.ejs            # Farm expense ledger
│   ├── login.ejs               # Sign-in page
│   ├── register.ejs            # Registration page
│   ├── 404.ejs                 # Not Found page
│   └── error.ejs               # Friendly server error page
├── .env.example
├── package.json
└── server.js
```

---

## ⚙️ Installation & Setup

### 1. Prerequisites
- **Node.js** v18 or higher (uses built-in `fetch` for weather queries)
- **MongoDB** (MongoDB Atlas connection string or local MongoDB Community Server)

### 2. Install Dependencies
```bash
cd cropManagement
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

Environment variables:
```env
PORT=8000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/crop_management?retryWrites=true&w=majority
# Optional development fallback when primary MongoDB (e.g. Atlas) is unreachable:
MONGO_FALLBACK_URI=mongodb://127.0.0.1:27017/crop_management
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7
```

*(Optional)* Open-Meteo endpoints default to `https://geocoding-api.open-meteo.com/v1/search` and `https://api.open-meteo.com/v1/forecast`. You can override them with `OPEN_METEO_GEOCODE_URL` and `OPEN_METEO_FORECAST_URL` if needed.

### 4. Database Setup
No manual seed command is required. On startup, `config/db.js` connects to MongoDB and automatically seeds the `cropcatalogs` collection from `utils/cropCatalogData.js` if empty (and backfills missing reference metadata fields on existing entries).

---

## 🚀 Running the Application

Development mode (auto-restarts on file changes):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

Open your browser at:
`http://localhost:8000`

---

## 📡 Key API Endpoints

| Area | Endpoints |
| :--- | :--- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST/GET /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile` |
| **Crops** | `GET/POST /api/crops`, `GET/PUT/DELETE /api/crops/:id`, `GET /api/crops/:id/estimate` |
| **Planning** | `GET /api/plans/catalog`, `GET /api/plans/catalog/:id`, `POST /api/plans/generate`, `GET /api/plans/:cropId`, `PUT /api/plans/:cropId/activities` |
| **Activities** | `GET/POST /api/activities`, `GET/PUT/DELETE /api/activities/:id`, `PATCH /api/activities/:id/status` |
| **Expenses** | `GET/POST /api/expenses`, `GET/PUT/DELETE /api/expenses/:id` |
| **Dashboard** | `GET /api/dashboard` |
| **Weather** | `GET /api/weather`, `PUT /api/weather/location` |
