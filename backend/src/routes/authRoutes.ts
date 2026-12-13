import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController';
import { authenticate } from '../middleware/authenticate';
import { validateEmptyQuery } from '../middleware/validateEmptyQuery';
import { authRateLimiter } from '../middleware/rateLimiters';

const router = Router();
router.use(validateEmptyQuery);

router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.get('/me', authenticate, getMe);

export default router;
