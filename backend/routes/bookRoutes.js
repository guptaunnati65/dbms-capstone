const express = require('express');
const {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
} = require('../controllers/bookController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadCover } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Public catalogue browsing allowed for landing/preview, authenticated gets extra user meta
const optionalProtect = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    return protect(req, res, next);
  }
  return next();
};

router.get('/', getBooks);
router.get('/:id', optionalProtect, getBookById);
router.post('/', protect, authorize('admin', 'librarian'), uploadCover.single('cover'), createBook);
router.put('/:id', protect, authorize('admin', 'librarian'), uploadCover.single('cover'), updateBook);
router.delete('/:id', protect, authorize('admin', 'librarian'), deleteBook);

module.exports = router;
