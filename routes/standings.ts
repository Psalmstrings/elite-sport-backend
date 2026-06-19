import { Router } from 'express';
import { getStandingsByCompetition, updateStandings } from '../controllers/standingsController';
import { auth, role } from '../middleware/authMiddleware';

const router = Router();

// Public readable routes
router.get('/:competitionId', getStandingsByCompetition);

// Editorial / administrative updates
router.put('/:competitionId', auth, role('editor', 'admin'), updateStandings);

export default router;
