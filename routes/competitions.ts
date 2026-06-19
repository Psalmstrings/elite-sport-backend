import { Router } from 'express';
import {
  getCompetitions,
  getCompetitionById,
  createCompetition,
  updateCompetition,
  deleteCompetition
} from '../controllers/competitionController';
import { auth, role } from '../middleware/authMiddleware';

const router = Router();

// Publicly readable endpoints
router.get('/', getCompetitions);
router.get('/:id', getCompetitionById);

// Editorial / Administrative operations
router.post('/', auth, role('editor', 'admin'), createCompetition);
router.put('/:id', auth, role('editor', 'admin'), updateCompetition);

// Administrative restricted operations
router.delete('/:id', auth, role('admin'), deleteCompetition);

export default router;
