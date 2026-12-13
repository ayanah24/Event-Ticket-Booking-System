import { Request, Response, Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';

const router = Router();

const safeUserResponse = (user: any) => {
  const safeUser = typeof user?.toObject === 'function' ? user.toObject() : { ...user };
  delete safeUser.password;
  return safeUser;
};

router.get('/protected', authenticate, (req: Request, res: Response) => {
  res.status(200).json({ message: 'Success', user: safeUserResponse(req.user) });
});

router.get('/admin-only', authenticate, requireAdmin, (req: Request, res: Response) => {
  res.status(200).json({ message: 'Admin Success', user: safeUserResponse(req.user) });
});

export default router;
