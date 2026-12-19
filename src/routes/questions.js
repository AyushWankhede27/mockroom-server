import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { generateQuestions } from '../services/questions.js';

const router = Router();

router.post('/generate', requireAuth, async (req, res, next) => {
  try {
    const { roleId = 'frontend', resumeText = '' } = req.body || {};
    const questions = await generateQuestions({
      roleId,
      resumeText: String(resumeText).slice(0, 8000),
    });
    res.json({ questions });
  } catch (err) {
    next(err);
  }
});

export default router;
