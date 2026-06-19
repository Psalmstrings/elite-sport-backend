import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

// Config & Seed
import { connectDB } from './config/db';
import { runSeed } from './utils/seed';

// Routes
import authRouter from './routes/auth';
import matchesRouter from './routes/matches';
import competitionsRouter from './routes/competitions';
import newsRouter from './routes/news';
import standingsRouter from './routes/standings';
import adminRouter from './routes/admin';

// Sockets
import { initSocketIO } from './sockets/scoreSocket';

// Middleware
import { errorHandler } from './middleware/errorHandler';
import { protect, authorize } from './middleware/authMiddleware';

async function startServer() {
  console.log('Elite Sport Server: Initializing build sequence...');

  // 1. Database Connection
  await connectDB();

  // 2. Auto-Seed Database if empty
  await runSeed();

  const app = express(); // Create the Express app

  // Create HTTP server for shared Socket.io support
  const server = http.createServer(app); // Create HTTP server for Socket.io
  initSocketIO(server);

  // 3. Middlewares
  app.use(cors({
    origin: true, // Allow dynamic matching of iframe origins
    credentials: true,
  }));

  app.use(cookieParser());
  app.use(morgan('dev')); // Log HTTP requests in a developer-friendly format
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Static files for local uploads fallback
  const uploadsPath = path.join(process.cwd(), 'uploads');
  app.use('/uploads', express.static(uploadsPath));

  // 4. Rate Limiting Configurations (production-grade protection)
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 300, // Limit each IP to 300 requests per 15m
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please throttle back activities.' }
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // Limit each IP to 50 login/register sessions per 15m
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Excessive credentials attempts. Access temporarily restricted.' }
  });

  app.use('/api', globalLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);

  app.get('/', (req, res) => {
    res.json({ success: true, message: 'Welcome to the Elite Sport Nigeria REST API. Please refer to documentation for usage details.' });
  });
  
  // Simple backend health diagnostic endpoint
  app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Elite Sport Nigeria REST API: Fully Functional.', timestamp: new Date() });
  });

  // 5. REST Route Registrations
  app.use('/api/auth', authRouter);
  app.use('/api/matches', matchesRouter);
  app.use('/api/competitions', competitionsRouter);
  app.use('/api/news', newsRouter);
  app.use('/api/standings', standingsRouter);

  // Protect Admin routes - only 'admin' role allowed
  app.use('/api/admin', protect, authorize('admin'), adminRouter);
  
  // Protect Editor actions (If you wanted to restrict POST/PUT on specific routers)
  // For example, protecting match updates:
  // app.use('/api/matches', protect, authorize('admin', 'editor'), matchesRouter);
  // Note: Usually, public GET routes remain unprotected inside the specific router files.

  // 7. Global Error Handler
  app.use(errorHandler);

  return { app, server }; // Return app and server for Vercel or local launch
}

// Conditional launch for local development
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  startServer().then(({ app, server }) => {
    const PORT = process.env.PORT || 5000; // Use process.env.PORT for Vercel, fallback to 5000 for local
    server.listen(PORT, () => {
      console.log(`=========================================`);
      console.log(`⚽ ELITE SPORT NIGERIA BACKEND ONLINE!`);
      console.log(`🌍 Server running: http://localhost:${PORT}`);
      console.log(`=========================================`);
    });
  }).catch((err) => {
    console.error('CRITICAL: Server boot thread crashed:', err);
  });
}

// Export the app for Vercel (Socket.io will not function as expected in a pure Vercel serverless environment)
let cachedApp: express.Application | null = null;
export default async (req: any, res: any) => {
  if (!cachedApp) {
    const { app } = await startServer();
    cachedApp = app;
  }
  return cachedApp(req, res);
};
