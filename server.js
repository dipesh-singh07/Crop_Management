const path = require('path');
const express = require('express');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

dotenv.config();

connectDB();

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

app.use(express.static(path.join(__dirname, 'public')));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Smart Crop Management API is healthy and running'
  });
});

app.use('/api/auth', require('./routers/authRouter'));
app.use('/api/crops', require('./routers/cropRouter'));
app.use('/api/activities', require('./routers/activityRouter'));
app.use('/api/dashboard', require('./routers/dashboardRouter'));
app.use('/api/plans', require('./routers/planRouter'));
app.use('/api/expenses', require('./routers/expenseRouter'));
app.use('/api/weather', require('./routers/weatherRouter'));
app.use('/', require('./routers/viewRouter'));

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

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

process.on('unhandledRejection', (err) => {
  console.error(`Unhandled Rejection Error: ${err.message}`);

  server.close(() => process.exit(1));
});

module.exports = app;
