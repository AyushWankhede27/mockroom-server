import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { speechFromMurf, murfEnabled } from '../services/murf.js';

const router = Router();

router.post('/', requireAuth, async (req, res, next) => {
  try {
    if (!murfEnabled()) {
      return res.status(503).json({ message: 'Voice is not configured on the server.' });
    }

    const text = String(req.body?.text || '').trim();
    if (!text || text.length > 600) {
      return res.status(400).json({ message: 'Text must be between 1 and 600 characters.' });
    }

    const audio = await speechFromMurf(text);
    res.set('Content-Type', 'audio/mpeg');
    res.send(audio);
  } catch (err) {
    next(err);
  }
});

export default router;
