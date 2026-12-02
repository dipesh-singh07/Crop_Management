const express = require('express');
const router = express.Router();
const { getWeather, saveFarmLocation } = require('../controllers/weatherController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', getWeather);
router.put('/location', saveFarmLocation);

module.exports = router;
