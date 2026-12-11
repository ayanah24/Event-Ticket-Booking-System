import { Request, Response, Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';

const router = Router();

router.get('/protected', authenticate, (req: Request, res: Response) => {
  res.status(200).json({ message: 'Success', user: (req as any).user });
});

router.get('/admin-only', authenticate, requireAdmin, (req: Request, res: Response) => {
  res.status(200).json({ message: 'Admin Success', user: (req as any).user });
});

export default router;
