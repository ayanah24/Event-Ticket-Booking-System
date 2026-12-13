import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/authRoutes';
import eventRoutes from './routes/eventRoutes';
import bookingRoutes from './routes/bookingRoutes';
import testRoutes from './routes/testRoutes';
import { errorHandler } from './middleware/errorHandler';
import { generalApiRateLimiter } from './middleware/rateLimiters';

const app = express();
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5174';

if (clientOrigin === '*') {
  throw new Error('CLIENT_ORIGIN must be a specific allowed origin, not *');
}

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5174';
      if (allowedOrigin === '*') return callback(new Error('CLIENT_ORIGIN must not be *'));
      callback(null, origin === allowedOrigin);
    },
  })
);
app.use(helmet());
app.use(express.json({ limit: '10kb' }));

const trustProxyHops = process.env.NODE_ENV === 'production'
  ? 1
  : Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0) {
  throw new Error('TRUST_PROXY_HOPS must be a non-negative integer');
}
app.set('trust proxy', trustProxyHops);

app.use('/api', generalApiRateLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api', bookingRoutes);
if (process.env.NODE_ENV === 'test') app.use('/api/test', testRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use(errorHandler);

export default app;
