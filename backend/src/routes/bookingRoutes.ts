import { Router } from 'express';
import * as bookingController from '../controllers/bookingController';
import { authenticate } from '../middleware/authenticate';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

router.post('/events/:id/book', authenticate, validateObjectId, bookingController.bookEvent);

export default router;
