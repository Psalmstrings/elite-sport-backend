import { Router } from 'express';
import {
  getUsers,
  createUser,
  toggleUserStatus,
  updateUserRole,
  deleteUser,
  getActivityLogs,
  getAdminStats
} from '../controllers/adminController';
import { auth, role } from '../middleware/authMiddleware';

const router = Router();

// Force administrative scope across all admin subroutes
router.use(auth);
router.use(role('admin'));

// Account directories Management
router.get('/users', getUsers);
router.post('/users', createUser);
router.patch('/users/:id/toggle-status', toggleUserStatus);
router.patch('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

// Audit feeds
router.get('/logs', getActivityLogs);

// Analytics counters
router.get('/stats', getAdminStats);

export default router;
