const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activityController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', activityController.getActivities);
router.post('/', activityController.createActivity);
router.patch('/:id/status', activityController.updateActivityStatus);
router.get('/:id', activityController.getActivity);
router.put('/:id', activityController.updateActivity);
router.delete('/:id', activityController.deleteActivity);

module.exports = router;
