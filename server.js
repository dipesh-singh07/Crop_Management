const path = require('path');
const express = require('express');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// 1. Load environment variables
dotenv.config();

// 2. Connect to Database (MongoDB Atlas)
connectDB();

// 3. Initialize Express Application
const app = express();

// 4. Body Parsing Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 5. Cookie Parsing Middleware (Reads JWT from HTTP-only cookies)
app.use(cookieParser());

// 6. Static Files Configuration (CSS, Client JS, Assets)
app.use(express.static(path.join(__dirname, 'public')));

// 7. View Engine Configuration (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 8. Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Smart Crop Management API is healthy and running'
  });
});

// 9. Mount Application Routers (API routes first, then SSR views)
app.use('/api/auth', require('./routers/authRouter'));
app.use('/api/crops', require('./routers/cropRouter'));
app.use('/api/activities', require('./routers/activityRouter'));
app.use('/api/dashboard', require('./routers/dashboardRouter'));
app.use('/api/plans', require('./routers/planRouter'));
app.use('/api/expenses', require('./routers/expenseRouter'));
app.use('/api/weather', require('./routers/weatherRouter'));
app.use('/', require('./routers/viewRouter'));

// 10. 404 Not Found Handler (API JSON vs SSR HTML)
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`
    });
  }
  res.status(404).render('404', {
    user: req.user || null,
    currentPath: req.path
  });
});

// 11. Centralized Error Handling Middleware (must be mounted after routes)
app.use(errorHandler);

// 11. Start Express Server
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled promise rejections gracefully
process.on('unhandledRejection', (err) => {
  console.error(`Unhandled Rejection Error: ${err.message}`);
  // Close server and exit process
  server.close(() => process.exit(1));
});

module.exports = app;
