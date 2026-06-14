import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { initializeDatabase } from './db';
import { UPLOADS_DIR as uploadsDir } from './paths';

// Initialize database
initializeDatabase();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
// In production the client is served from the same origin, so CORS is not
// strictly required, but we keep it permissive for flexibility (e.g. a
// separately-hosted frontend or local dev pointing at a remote API).
app.use(cors({
  origin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
    : true,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Import routes
import technologiesRouter from './routes/technologies';
import materialsRouter from './routes/materials';
import pricingRouter from './routes/pricing';
import quoteRouter from './routes/quote';
import ordersRouter from './routes/orders';

// Public routes
app.use('/api/technologies', technologiesRouter);
app.use('/api/quote', quoteRouter);

// Admin routes for technologies
app.get('/api/admin/technologies', (req, res, next) => {
  req.url = '/admin';
  technologiesRouter(req, res, next);
});
app.post('/api/admin/technologies', (req, res, next) => {
  req.url = '/admin';
  technologiesRouter(req, res, next);
});
app.put('/api/admin/technologies/:id', (req, res, next) => {
  req.url = `/admin/${req.params.id}`;
  technologiesRouter(req, res, next);
});

// Admin routes for materials
app.use('/api/admin/materials', materialsRouter);

// Admin routes for pricing
app.use('/api/admin/pricing', pricingRouter);

// Admin routes for orders
app.get('/api/admin/orders', (req, res, next) => {
  req.url = '/admin';
  ordersRouter(req, res, next);
});
app.put('/api/admin/orders/:id/status', (req, res, next) => {
  req.url = `/admin/${req.params.id}/status`;
  ordersRouter(req, res, next);
});
app.get('/api/admin/orders/:id/file', (req, res, next) => {
  req.url = `/admin/${req.params.id}/file`;
  ordersRouter(req, res, next);
});

// Customer orders
app.use('/api/orders', ordersRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// JSON 404 for any unmatched API route
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Serve the built React client (production) and fall back to index.html so
// client-side routes like /admin work on direct navigation / refresh.
const clientDist = process.env.CLIENT_DIST || path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
  console.log(`Serving client from: ${clientDist}`);
} else {
  console.log('Client build not found — running in API-only mode (use Vite dev server for the UI).');
}

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large. Maximum size is 50MB.' });
  }

  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Print3D Studio server running on http://localhost:${PORT}`);
  console.log(`Uploads directory: ${uploadsDir}`);
});

export default app;
