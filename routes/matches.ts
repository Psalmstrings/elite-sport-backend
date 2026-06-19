import { Router } from 'express';
import {
  getMatches,
  getLiveMatches,
  getUpcomingMatches,
  getFeaturedMatch,
  getMatchById,
  createMatch,
  updateMatch,
  updateScore,
  updateStatus,
  deleteMatch
} from '../controllers/matchController';
import { auth, role } from '../middleware/authMiddleware';

const router = Router();

// Publicly readable endpoints
router.get('/', getMatches);
router.get('/live', getLiveMatches);
router.get('/upcoming', getUpcomingMatches);
router.get('/featured', getFeaturedMatch);
router.get('/:id', getMatchById);

// Editorial & Administrative operations
router.post('/', auth, role('editor', 'admin'), createMatch);
router.put('/:id', auth, role('editor', 'admin'), updateMatch);
router.patch('/:id/score', auth, role('editor', 'admin'), updateScore);
router.patch('/:id/status', auth, role('editor', 'admin'), updateStatus);

// Administrative restricted operations
router.delete('/:id', auth, role('admin'), deleteMatch);

export default router;
