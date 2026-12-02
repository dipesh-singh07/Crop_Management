const express = require('express');
const router = express.Router();

const {
  createActivity,
  getActivities,
  getActivity,
  updateActivity,
  updateActivityStatus,
  deleteActivity
} = require('../controllers/activityController');

const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .post(createActivity)
  .get(getActivities);

router.patch('/:id/status', updateActivityStatus);

router.route('/:id')
  .get(getActivity)
  .put(updateActivity)
  .delete(deleteActivity);

module.exports = router;
