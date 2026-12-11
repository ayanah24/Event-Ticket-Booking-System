import { Router } from 'express';
import { createEvent } from '../controllers/eventController';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';

const router = Router();

router.post('/', authenticate, requireAdmin, createEvent);

export default router;
