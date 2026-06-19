import { Router } from 'express';
import { register, login, refresh, logout, me } from '../controllers/authController';
import { auth, role } from '../middleware/authMiddleware';

const router = Router();

// Public login & token refreshers
router.post('/login', login);
router.post('/refresh', refresh);

// Protected routes
router.post('/register', auth, role('admin'), register);
router.post('/logout', auth, logout);
router.get('/me', auth, me);

export default router;
