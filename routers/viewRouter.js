const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Crop = require('../models/Crop');
const Activity = require('../models/Activity');
const { protect } = require('../middleware/auth');

/**
 * =========================================================================
 * VIEW ROUTER (routers/viewRouter.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Serves server-side rendered (SSR) HTML pages using EJS templates:
 * - Login & Registration pages.
 * - Farmer Dashboard.
 * - Crop Management views (list, add, edit).
 * - Activity Logging views.
 * 
 * WHY WE NEED THIS:
 * - Preserves Blinkit clone architecture: keeps server.js clean.
 * - Combines JWT cookie-based session verification with friendly browser redirects.
 * =========================================================================
 */

// Helper middleware to check if user is already logged in for guest pages (/login, /register)
const redirectIfAuthenticated = async (req, res, next) => {
  if (req.cookies && req.cookies.token) {
    try {
      const decoded = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) {
        return res.redirect('/dashboard');
      }
    } catch (err) {
      // Invalid token, continue to login page
    }
  }
  next();
};

// Root route: Redirect to dashboard if logged in, else login
router.get('/', (req, res) => {
  if (req.cookies && req.cookies.token) {
    return res.redirect('/dashboard');
  }
  res.redirect('/login');
});

// GET /login - Show login page
router.get('/login', redirectIfAuthenticated, (req, res) => {
  res.render('login', { error: null, success: null });
});

// POST /login - Handle form login submission from browser
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.render('login', { error: 'Please enter both email and password', success: null });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.render('login', { error: 'Invalid email or password', success: null });
    }

    // Set cookie and redirect to dashboard
    const token = user.getSignedJwtToken();
    res.cookie('token', token, {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      httpOnly: true
    });

    res.redirect('/dashboard');
  } catch (err) {
    res.render('login', { error: 'An error occurred during login', success: null });
  }
});

// GET /register - Show register page
router.get('/register', redirectIfAuthenticated, (req, res) => {
  res.render('register', { error: null });
});

// POST /register - Handle registration form submission
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.render('register', { error: 'All fields are required' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.render('register', { error: 'An account with this email already exists' });
    }

    const user = await User.create({ name, email, password, role: 'farmer' });
    const token = user.getSignedJwtToken();

    res.cookie('token', token, {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      httpOnly: true
    });

    res.redirect('/dashboard');
  } catch (err) {
    res.render('register', { error: err.message || 'Registration failed' });
  }
});

// GET /dashboard - Render farmer dashboard
router.get('/dashboard', protect, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalCrops,
      statusBreakdown,
      upcomingHarvests,
      recentActivities,
      totalExpensesResult
    ] = await Promise.all([
      Crop.countDocuments({ user: userId }),
      Crop.aggregate([
        { $match: { user: req.user._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Crop.find({
        user: userId,
        status: { $ne: 'harvested' },
        expectedHarvestDate: { $gte: today }
      }).sort({ expectedHarvestDate: 1 }).limit(5),
      Activity.find({ user: userId })
        .populate('crop', 'name status')
        .sort({ date: -1 })
        .limit(5),
      Activity.aggregate([
        { $match: { user: req.user._id } },
        { $group: { _id: null, totalSpent: { $sum: '$cost' } } }
      ])
    ]);

    const cropsByStatus = { planned: 0, growing: 0, ready: 0, harvested: 0 };
    statusBreakdown.forEach(g => {
      if (cropsByStatus.hasOwnProperty(g._id)) cropsByStatus[g._id] = g.count;
    });

    const totalOperationalCost = totalExpensesResult.length > 0 ? totalExpensesResult[0].totalSpent : 0;

    res.render('dashboard', {
      user: req.user,
      summary: {
        totalCrops,
        activeCrops: cropsByStatus.growing + cropsByStatus.ready + cropsByStatus.planned,
        totalOperationalCost
      },
      cropsByStatus,
      upcomingHarvests,
      recentActivities
    });
  } catch (err) {
    next(err);
  }
});

// GET /crops - Render crops inventory with search and filter
router.get('/crops', protect, async (req, res, next) => {
  try {
    const query = { user: req.user.id };

    if (req.query.status) {
      query.status = req.query.status.toLowerCase();
    }
    if (req.query.search) {
      query.name = { $regex: req.query.search.trim(), $options: 'i' };
    }

    const crops = await Crop.find(query).sort({ createdAt: -1 });

    res.render('crops', {
      user: req.user,
      crops,
      search: req.query.search,
      status: req.query.status
    });
  } catch (err) {
    next(err);
  }
});

// GET /crops/add - Render add crop form
router.get('/crops/add', protect, (req, res) => {
  res.render('addCrop', { user: req.user, error: null });
});

// POST /crops/add - Process add crop form
router.post('/crops/add', protect, async (req, res) => {
  try {
    const {
      name,
      landArea,
      sowingDate,
      expectedHarvestDate,
      status,
      estimatedYieldPerUnit,
      estimatedPricePerUnit
    } = req.body;

    if (new Date(expectedHarvestDate) < new Date(sowingDate)) {
      return res.render('addCrop', {
        user: req.user,
        error: 'Expected harvest date cannot be earlier than sowing date'
      });
    }

    await Crop.create({
      user: req.user.id,
      name,
      landArea,
      sowingDate,
      expectedHarvestDate,
      status: status || 'planned',
      estimatedYieldPerUnit: estimatedYieldPerUnit || 0,
      estimatedPricePerUnit: estimatedPricePerUnit || 0
    });

    res.redirect('/crops');
  } catch (err) {
    res.render('addCrop', { user: req.user, error: err.message || 'Failed to add crop' });
  }
});

// GET /crops/:id/edit - Render edit crop form
router.get('/crops/:id/edit', protect, async (req, res, next) => {
  try {
    const crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
    if (!crop) return res.redirect('/crops');

    res.render('editCrop', { user: req.user, crop, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /crops/:id/edit - Process edit crop form
router.post('/crops/:id/edit', protect, async (req, res) => {
  try {
    const crop = await Crop.findOne({ _id: req.params.id, user: req.user.id });
    if (!crop) return res.redirect('/crops');

    const sowingDate = req.body.sowingDate || crop.sowingDate;
    const expectedHarvestDate = req.body.expectedHarvestDate || crop.expectedHarvestDate;

    if (new Date(expectedHarvestDate) < new Date(sowingDate)) {
      return res.render('editCrop', {
        user: req.user,
        crop,
        error: 'Expected harvest date cannot be earlier than sowing date'
      });
    }

    await Crop.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { runValidators: true }
    );

    res.redirect('/crops');
  } catch (err) {
    const crop = await Crop.findById(req.params.id);
    res.render('editCrop', { user: req.user, crop, error: err.message || 'Failed to update crop' });
  }
});

// GET /activities - Render activities list and logging form
router.get('/activities', protect, async (req, res, next) => {
  try {
    const query = { user: req.user.id };
    if (req.query.cropId) query.crop = req.query.cropId;
    if (req.query.type) query.type = req.query.type.toLowerCase();

    const [crops, activities] = await Promise.all([
      Crop.find({ user: req.user.id }).sort({ name: 1 }),
      Activity.find(query).populate('crop', 'name status landArea').sort({ date: -1 })
    ]);

    res.render('activities', {
      user: req.user,
      crops,
      activities,
      selectedCrop: req.query.cropId || '',
      selectedType: req.query.type || '',
      error: null,
      success: null
    });
  } catch (err) {
    next(err);
  }
});

// POST /activities - Process quick activity logging
router.post('/activities', protect, async (req, res) => {
  try {
    const { crop: cropId, type, description, quantity, cost, date } = req.body;

    const crop = await Crop.findOne({ _id: cropId, user: req.user.id });
    if (!crop) {
      const [crops, activities] = await Promise.all([
        Crop.find({ user: req.user.id }),
        Activity.find({ user: req.user.id }).populate('crop').sort({ date: -1 })
      ]);
      return res.render('activities', {
        user: req.user,
        crops,
        activities,
        selectedCrop: '',
        selectedType: '',
        error: 'Invalid crop selected',
        success: null
      });
    }

    await Activity.create({
      user: req.user.id,
      crop: crop._id,
      type,
      description: description || '',
      quantity: quantity || 0,
      cost: cost || 0,
      date: date || Date.now()
    });

    res.redirect('/activities');
  } catch (err) {
    res.redirect('/activities');
  }
});

module.exports = router;
