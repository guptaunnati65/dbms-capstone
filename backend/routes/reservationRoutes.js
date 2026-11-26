const express = require('express');
const {
  createReservation,
  getReservations,
  updateReservation,
  deleteReservation,
} = require('../controllers/reservationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', createReservation);
router.get('/', getReservations);
router.put('/:id', updateReservation);
router.delete('/:id', deleteReservation);

module.exports = router;
