import { Router } from 'express';
import * as bookingController from '../controllers/bookingController';
import { authenticate } from '../middleware/authenticate';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

router.post('/events/:id/book', authenticate, validateObjectId, bookingController.bookEvent);
router.get('/bookings/me', authenticate, bookingController.getMyBookings);
router.post('/bookings/:id/cancel', authenticate, validateObjectId, bookingController.cancelBooking);

export default router;
