const express = require('express');
const router = express.Router();

/**
 * =========================================================================
 * EXPENSE ROUTER (routers/expenseRouter.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Routes all /api/expenses requests to expenseController methods:
 * 1. POST   /api/expenses       -> Record a new actual farm expense
 * 2. GET    /api/expenses       -> List expenses (supports ?cropId= and ?category=)
 * 3. GET    /api/expenses/:id   -> Get single expense details
 * 4. PUT    /api/expenses/:id   -> Update an expense record
 * 5. DELETE /api/expenses/:id   -> Delete an expense record
 * 
 * All routes are automatically protected with the `protect` middleware.
 * =========================================================================
 */

const {
  createExpense,
  getExpenses,
  getExpense,
  updateExpense,
  deleteExpense
} = require('../controllers/expenseController');

const { protect } = require('../middleware/auth');

// Protect all expense endpoints
router.use(protect);

// Collection endpoints: /api/expenses
router.route('/')
  .post(createExpense)
  .get(getExpenses);

// Individual item endpoints: /api/expenses/:id
router.route('/:id')
  .get(getExpense)
  .put(updateExpense)
  .delete(deleteExpense);

module.exports = router;
