import { Request, Response, Router } from 'express';

const router = Router();

router.post('/', (req: Request, res: Response) => {
  res.status(501).send('Not implemented');
});

export default router;
