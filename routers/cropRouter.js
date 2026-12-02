const express = require('express');
const router = express.Router();
const cropController = require('../controllers/cropController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', cropController.getCrops);
router.post('/', cropController.createCrop);
router.get('/:id/estimate', cropController.getCropEstimate);
router.get('/:id', cropController.getCrop);
router.put('/:id', cropController.updateCrop);
router.delete('/:id', cropController.deleteCrop);

module.exports = router;
