const express = require('express');
const {
  issueBook,
  returnBook,
  getTransactions,
  getTransactionById,
} = require('../controllers/transactionController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/issue', authorize('admin', 'librarian'), issueBook);
router.post('/return', authorize('admin', 'librarian'), returnBook);
router.get('/', getTransactions);
router.get('/:id', getTransactionById);

module.exports = router;
