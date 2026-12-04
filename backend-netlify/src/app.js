import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';

export const app = express();

const corsOptions = {
  origin: env.corsOrigin,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.disable('x-powered-by');
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use('/api', routes);
app.use('/.netlify/functions/api', routes);
app.use(['/api', '/.netlify/functions/api'], (req, res) => {
  res.status(404).json({ error: { message: 'API route not found' } });
});
app.use(errorHandler);

export default app;
