import { Router } from 'express';
import {
  getNews,
  getNewsBySlug,
  createNews,
  updateNews,
  togglePublishNews,
  deleteNews,
  uploadNewsImage
} from '../controllers/newsController';
import { auth, role } from '../middleware/authMiddleware';
import { upload } from '../middleware/upload';

const router = Router();

// Public readable routes
router.get('/', getNews);
router.get('/:slug', getNewsBySlug);

// Editorial / Admin operations
router.post('/', auth, role('editor', 'admin'), createNews);
router.put('/:id', auth, role('editor', 'admin'), updateNews);
router.patch('/:id/publish', auth, role('editor', 'admin'), togglePublishNews);

// Upload endpoint mapping with multipart parsing
router.post('/:id/image', auth, role('editor', 'admin'), upload.single('image'), uploadNewsImage);

// Administrative restricted operations
router.delete('/:id', auth, role('admin'), deleteNews);

export default router;
