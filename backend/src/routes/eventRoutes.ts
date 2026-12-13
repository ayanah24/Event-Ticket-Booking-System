import { Router } from 'express';
import { createEvent, listEvents, searchEvents, updateEvent, deleteEvent, addSeats, getEvent } from '../controllers/eventController';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validateObjectId } from '../middleware/validateObjectId';
import { validateEmptyQuery } from '../middleware/validateEmptyQuery';

const router = Router();

router.get('/search', authenticate, searchEvents);
router.use(validateEmptyQuery);
router.get('/', authenticate, listEvents);
router.get('/:id', authenticate, validateObjectId, getEvent);
router.post('/', authenticate, requireAdmin, createEvent);
router.post('/:id/add-seats', authenticate, requireAdmin, validateObjectId, addSeats);
router.put('/:id', authenticate, requireAdmin, validateObjectId, updateEvent);
router.delete('/:id', authenticate, requireAdmin, validateObjectId, deleteEvent);

export default router;
