import { Router } from 'express';
import { createEvent, listEvents, searchEvents } from '../controllers/eventController';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';

const router = Router();

router.get('/search', authenticate, searchEvents);
router.get('/', authenticate, listEvents);
router.post('/', authenticate, requireAdmin, createEvent);

export default router;
