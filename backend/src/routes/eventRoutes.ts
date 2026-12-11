import { Router } from 'express';
import { createEvent, listEvents, searchEvents, updateEvent, deleteEvent } from '../controllers/eventController';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';
import { validateObjectId } from '../middleware/validateObjectId';

const router = Router();

router.get('/search', authenticate, searchEvents);
router.get('/', authenticate, listEvents);
router.post('/', authenticate, requireAdmin, createEvent);
router.put('/:id', authenticate, requireAdmin, validateObjectId, updateEvent);
router.delete('/:id', authenticate, requireAdmin, validateObjectId, deleteEvent);

export default router;
