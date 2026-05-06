import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import mpesaRoutes from './routes/mpesa.routes';

const app = express();

app.use(helmet());
app.use(express.json({ limit: '1mb' }));

app.use(
  cors({
    origin: env.allowedOrigins === '*' ? true : env.allowedOrigins.split(',')
  })
);

app.get('/', (_req, res) => {
  res.json({ success: true, name: 'neo-pay-backend', version: '1.0.0' });
});

app.use('/api/mpesa', mpesaRoutes);

export default app;

