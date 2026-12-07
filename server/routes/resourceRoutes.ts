import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  uploadResource,
  getResources,
  upvoteResource,
  recordDownload,
  downloadResource,
  viewResource,
  checkDuplicateResource,
} from '../controllers/resourceController.js';
import {
  getResourceComments,
  addResourceComment,
  markCommentHelpful,
  rateResource,
  reportResource,
} from '../controllers/communityController.js';

const router = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (_req, file, cb) => {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueName = `${Date.now()}-${cleanName}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.route('/')
  .post(upload.single('file'), uploadResource)
  .get(getResources);

router.get('/check-duplicate', checkDuplicateResource);

router.get('/:id/download', downloadResource);
router.patch('/:id/download', recordDownload);
router.post('/:id/download', recordDownload);
router.get('/:id/view', viewResource);

router.patch('/:id/upvote', upvoteResource);
router.post('/:id/upvote', upvoteResource);

router.get('/:id/comments', getResourceComments);
router.post('/:id/comments', addResourceComment);
router.patch('/:id/comments/:commentId/helpful', markCommentHelpful);
router.patch('/:id/rate', rateResource);
router.post('/:id/report', reportResource);

export default router;
