import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import env from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import healthRoutes from './routes/health.routes.js';
import readingsRoutes from './routes/readings.routes.js';
import doctorRoutes from './routes/doctor.routes.js';
import meRoutes from './routes/me.routes.js';
import reportsRoutes from './routes/reports.routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

if (env.nodeEnv !== 'test') {
  app.set('trust proxy', 1);
}

app.use(helmet());

const allowedOrigins = env.clientOrigin.split(',').map((o) => o.trim());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: '100kb' }));

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/me', meRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/readings', readingsRoutes);
app.use('/api/reports', reportsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
