const express = require('express');
const router = express.Router();

const {
  createCrop,
  getCrops,
  getCrop,
  updateCrop,
  deleteCrop,
  getCropEstimate
} = require('../controllers/cropController');

const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .post(createCrop)
  .get(getCrops);

router.get('/:id/estimate', getCropEstimate);

router.route('/:id')
  .get(getCrop)
  .put(updateCrop)
  .delete(deleteCrop);

module.exports = router;
