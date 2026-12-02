const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const CropCatalog = require('../models/CropCatalog');
const Expense = require('../models/Expense');
const { protect } = require('../middleware/auth');
const { getCookieOptions, logout } = require('../controllers/authController');
const { getDashboardData } = require('../controllers/dashboardController');
const { createPersonalizedCropPlan, buildCropPlanData } = require('../controllers/planController');
const { syncCropTotals } = require('../utils/calculator');

/**
 * =========================================================================
 * VIEW ROUTER (routers/viewRouter.js)
 * =========================================================================
 *
 * Serves server-side rendered (SSR) HTML pages using EJS templates while
 * reusing controller helpers so business logic is never duplicated.
 * =========================================================================
 */

// Attach currentPath to all view renders for active navbar highlighting
router.use((req, res, next) => {
  res.locals.currentPath = req.path;
  next();
});

const redirectIfAuthenticated = async (req, res, next) => {
  if (req.cookies && req.cookies.token && req.cookies.token !== 'none') {
    try {
      const decoded = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) {
        return res.redirect('/dashboard');
      }
    } catch (err) {
      res.clearCookie('token');
    }
  }
  next();
};

// Root route: Redirect to dashboard if logged in, else login
router.get('/', (req, res) => {
  if (req.cookies && req.cookies.token && req.cookies.token !== 'none') {
    return res.redirect('/dashboard');
  }
  res.redirect('/login');
});

// GET /login
router.get('/login', redirectIfAuthenticated, (req, res) => {
  res.render('login', { error: null, success: null, formData: {} });
});

// POST /login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.render('login', {
        error: 'Please enter both email and password',
        success: null,
        formData: { email }
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.render('login', {
        error: 'Invalid email or password',
        success: null,
        formData: { email }
      });
    }

    const token = user.getSignedJwtToken();
    res.cookie('token', token, getCookieOptions());
    res.redirect('/dashboard');
  } catch (err) {
    res.render('login', {
      error: 'An error occurred during login',
      success: null,
      formData: { email: req.body.email || '' }
    });
  }
});

// GET /register
router.get('/register', redirectIfAuthenticated, (req, res) => {
  res.render('register', { error: null, formData: {} });
});

// POST /register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.render('register', {
        error: 'All fields are required',
        formData: { name, email }
      });
    }

    if (password.length < 6) {
      return res.render('register', {
        error: 'Password must be at least 6 characters',
        formData: { name, email }
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.render('register', {
        error: 'An account with this email already exists',
        formData: { name, email }
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.trim(),
      password,
      role: 'farmer'
    });
    const token = user.getSignedJwtToken();

    res.cookie('token', token, getCookieOptions());
    res.redirect('/dashboard');
  } catch (err) {
    res.render('register', {
      error: err.message || 'Registration failed',
      formData: { name: req.body.name || '', email: req.body.email || '' }
    });
  }
});

// Convenience logout route for browser navigation
router.get('/logout', logout);

// GET /dashboard
router.get('/dashboard', protect, async (req, res, next) => {
  try {
    const dashboardData = await getDashboardData(req.user.id);
    res.render('dashboard', {
      user: req.user,
      ...dashboardData
    });
  } catch (err) {
    next(err);
  }
});

// GET /crops
router.get('/crops', protect, async (req, res, next) => {
  try {
    const query = { user: req.user.id };

    if (req.query.status) {
      query.status = req.query.status.toLowerCase();
    }
    if (req.query.season) {
      query.season = req.query.season;
    }
    if (req.query.search) {
      query.name = { $regex: req.query.search.trim(), $options: 'i' };
    }

    const crops = await Crop.find(query).sort({ createdAt: -1 });

    res.render('crops', {
      user: req.user,
      crops,
      search: req.query.search || '',
      status: req.query.status || '',
      season: req.query.season || ''
    });
  } catch (err) {
    next(err);
  }
});

// GET /crops/add
router.get('/crops/add', protect, (req, res) => {
  res.render('addCrop', { user: req.user, error: null, formData: {} });
});

// POST /crops/add
router.post('/crops/add', protect, async (req, res) => {
  try {
    const {
      name,
      season,
      landArea,
      landUnit,
      sowingDate,
      expectedHarvestDate,
      status,
      estimatedYieldPerUnit,
      estimatedPricePerUnit,
      notes
    } = req.body;

    if (!name || !name.trim() || !landArea || !sowingDate || !expectedHarvestDate) {
      return res.render('addCrop', {
        user: req.user,
        error: 'Please fill in all required crop fields.',
        formData: req.body
      });
    }

    const sowing = new Date(sowingDate);
    const harvest = new Date(expectedHarvestDate);
    if (isNaN(sowing.getTime()) || isNaN(harvest.getTime()) || harvest < sowing) {
      return res.render('addCrop', {
        user: req.user,
        error: 'Expected harvest date cannot be earlier than sowing date.',
        formData: req.body
      });
    }

    const durationDays = Math.max(1, Math.round((harvest - sowing) / (1000 * 60 * 60 * 24)));

    await Crop.create({
      user: req.user.id,
      name: name.trim(),
      season: season || 'Rabi',
      landArea: Number(landArea),
      landUnit: landUnit || req.user.preferredLandUnit || 'acres',
      sowingDate: sowing,
      durationDays,
      expectedHarvestDate: harvest,
      status: status || 'planned',
      estimatedYieldPerUnit: Number(estimatedYieldPerUnit) || 0,
      estimatedPricePerUnit: Number(estimatedPricePerUnit) || 0,
      notes: notes ? notes.trim() : ''
    });

    res.redirect('/crops');
  } catch (err) {
    res.render('addCrop', {
      user: req.user,
      error: err.message || 'Failed to add crop',
      formData: req.body
    });
  }
});

// GET /crops/:id/edit
router.get('/crops/:id/edit', protect, async (req, res, next) => {
  try {
    const crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
    if (!crop) return res.redirect('/crops');

    res.render('editCrop', { user: req.user, crop, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /crops/:id/edit
router.post('/crops/:id/edit', protect, async (req, res, next) => {
  let crop = null;
  try {
    crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
    if (!crop) return res.redirect('/crops');

    const sowingDate = req.body.sowingDate ? new Date(req.body.sowingDate) : crop.sowingDate;
    const expectedHarvestDate = req.body.expectedHarvestDate
      ? new Date(req.body.expectedHarvestDate)
      : crop.expectedHarvestDate;

    if (isNaN(sowingDate.getTime()) || isNaN(expectedHarvestDate.getTime()) || expectedHarvestDate < sowingDate) {
      return res.render('editCrop', {
        user: req.user,
        crop,
        error: 'Expected harvest date cannot be earlier than sowing date'
      });
    }

    const updates = {
      name: (req.body.name || crop.name).trim(),
      season: req.body.season || crop.season,
      landArea: Number(req.body.landArea) || crop.landArea,
      landUnit: req.body.landUnit || crop.landUnit,
      sowingDate,
      expectedHarvestDate,
      durationDays: Math.max(1, Math.round((expectedHarvestDate - sowingDate) / (1000 * 60 * 60 * 24))),
      status: req.body.status || crop.status,
      estimatedYieldPerUnit: Number(req.body.estimatedYieldPerUnit) || 0,
      estimatedPricePerUnit: Number(req.body.estimatedPricePerUnit) || 0,
      actualYield: Number(req.body.actualYield) || 0,
      actualSellingPrice: Number(req.body.actualSellingPrice) || 0,
      notes: req.body.notes !== undefined ? req.body.notes.trim() : crop.notes
    };

    if (req.body.actualHarvestDate) {
      updates.actualHarvestDate = new Date(req.body.actualHarvestDate);
    } else if (updates.status === 'harvested' && !crop.actualHarvestDate) {
      updates.actualHarvestDate = new Date();
    }

    await Crop.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      { runValidators: true }
    );

    res.redirect('/crops');
  } catch (err) {
    if (!crop) return next(err);
    res.render('editCrop', { user: req.user, crop, error: err.message || 'Failed to update crop' });
  }
});

// GET /plan - Smart Crop Planning page
router.get('/plan', protect, async (req, res, next) => {
  try {
    const query = {};
    if (req.query.season) query.season = req.query.season;
    if (req.query.soil) query.soilTypes = req.query.soil;

    const [catalog, plannedCrops] = await Promise.all([
      CropCatalog.find(query).sort({ name: 1 }),
      Crop.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(6)
    ]);

    res.render('plan', {
      user: req.user,
      catalog,
      plannedCrops,
      selectedSeason: req.query.season || '',
      selectedSoil: req.query.soil || '',
      error: null
    });
  } catch (err) {
    next(err);
  }
});

// POST /plan - Handle SSR crop plan generation and redirect to /plan/:cropId
router.post('/plan', protect, async (req, res, next) => {
  try {
    const { cropCatalogId, landArea, landUnit, sowingDate, customName, notes } = req.body;
    const result = await createPersonalizedCropPlan({
      userId: req.user.id,
      cropCatalogId,
      landArea,
      landUnit: landUnit || req.user.preferredLandUnit || 'acres',
      sowingDate,
      customName,
      notes
    });

    res.redirect(`/plan/${result.crop._id}`);
  } catch (err) {
    try {
      const [catalog, plannedCrops] = await Promise.all([
        CropCatalog.find().sort({ name: 1 }),
        Crop.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(6)
      ]);
      res.render('plan', {
        user: req.user,
        catalog,
        plannedCrops,
        selectedSeason: '',
        selectedSoil: '',
        error: err.message || 'Failed to generate crop plan'
      });
    } catch (renderErr) {
      next(renderErr);
    }
  }
});

// GET /plan/:cropId - Detailed Crop Plan, Milestones, Reference Schedules & Budget Variance
router.get('/plan/:cropId', protect, async (req, res, next) => {
  try {
    const planData = await buildCropPlanData(req.params.cropId, req.user.id);
    if (!planData) return res.redirect('/crops');

    res.render('planDetail', {
      user: req.user,
      ...planData,
      error: null
    });
  } catch (err) {
    next(err);
  }
});

// GET /activities - Render activities list and logging form
router.get('/activities', protect, async (req, res, next) => {
  try {
    const query = { user: req.user.id };
    if (req.query.cropId) query.crop = req.query.cropId;
    if (req.query.type) query.type = req.query.type.toLowerCase();
    if (req.query.status) query.status = req.query.status.toLowerCase();

    const [crops, activities] = await Promise.all([
      Crop.find({ user: req.user.id }).sort({ name: 1 }),
      Activity.find(query).populate('crop', 'name status landArea landUnit').sort({ scheduledDate: -1, date: -1 })
    ]);

    res.render('activities', {
      user: req.user,
      crops,
      activities,
      selectedCrop: req.query.cropId || '',
      selectedType: req.query.type || '',
      selectedStatus: req.query.status || '',
      error: req.query.error || null,
      success: req.query.success || null
    });
  } catch (err) {
    next(err);
  }
});

// POST /activities - Process quick activity logging
router.post('/activities', protect, async (req, res) => {
  try {
    const { crop: cropId, type, title, description, quantity, unit, cost, date, status } = req.body;

    const crop = await Crop.findOne({ _id: cropId, user: req.user.id });
    if (!crop) {
      return res.redirect('/activities?error=' + encodeURIComponent('Please select a valid crop.'));
    }

    const parsedCost = Number(cost) || 0;
    await Activity.create({
      user: req.user.id,
      crop: crop._id,
      title: title ? title.trim() : '',
      type,
      description: description ? description.trim() : '',
      quantity: Number(quantity) || 0,
      unit: unit ? unit.trim() : '',
      cost: parsedCost,
      actualCost: parsedCost,
      date: date || Date.now(),
      scheduledDate: date || Date.now(),
      status: status || 'completed'
    });

    await syncCropTotals(crop._id, req.user.id);
    res.redirect('/activities?success=' + encodeURIComponent('Farming activity logged successfully!'));
  } catch (err) {
    res.redirect('/activities?error=' + encodeURIComponent(err.message || 'Failed to log activity.'));
  }
});

// GET /expenses - Dedicated Farm Expense Tracker
router.get('/expenses', protect, async (req, res, next) => {
  try {
    const query = { user: req.user.id };
    if (req.query.cropId) query.crop = req.query.cropId;
    if (req.query.category) query.category = req.query.category.toLowerCase();

    const [crops, expenses] = await Promise.all([
      Crop.find({ user: req.user.id }).sort({ name: 1 }),
      Expense.find(query)
        .populate('crop', 'name status landArea landUnit totalEstimatedCost totalActualCost')
        .populate('activity', 'title category')
        .sort({ date: -1, createdAt: -1 })
    ]);

    const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const categoryTotals = {};
    expenses.forEach((e) => {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + (e.amount || 0);
    });

    res.render('expenses', {
      user: req.user,
      crops,
      expenses,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      categoryTotals,
      selectedCrop: req.query.cropId || '',
      selectedCategory: req.query.category || '',
      error: req.query.error || null,
      success: req.query.success || null
    });
  } catch (err) {
    next(err);
  }
});

// POST /expenses - Log actual farm expense from browser form
router.post('/expenses', protect, async (req, res) => {
  try {
    const { crop: cropId, category, description, amount, date, receiptNumber } = req.body;

    const crop = await Crop.findOne({ _id: cropId, user: req.user.id });
    if (!crop) {
      return res.redirect('/expenses?error=' + encodeURIComponent('Please select a valid crop.'));
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.redirect('/expenses?error=' + encodeURIComponent('Expense amount must be greater than 0.'));
    }

    await Expense.create({
      user: req.user.id,
      crop: crop._id,
      category,
      description: (description || '').trim(),
      amount: numAmount,
      date: date || Date.now(),
      receiptNumber: receiptNumber ? receiptNumber.trim() : ''
    });

    await syncCropTotals(crop._id, req.user.id);
    res.redirect('/expenses?success=' + encodeURIComponent('Expense recorded successfully!'));
  } catch (err) {
    res.redirect('/expenses?error=' + encodeURIComponent(err.message || 'Failed to record expense.'));
  }
});

module.exports = router;
