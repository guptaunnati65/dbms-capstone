const express = require('express');
const { getFines, payFine } = require('../controllers/fineController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getFines);
router.put('/:id/pay', authorize('admin', 'librarian'), payFine);

module.exports = router;
