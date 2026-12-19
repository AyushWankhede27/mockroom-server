import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import Session from '../models/Session.js';
import { scoreInterview } from '../services/scoring.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const sessions = await Session.find({ user: req.userId }).sort({ createdAt: -1 }).limit(100);
    res.json(sessions.map((s) => s.toClient()));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const session = await Session.findOne({ _id: req.params.id, user: req.userId });
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    res.json(session.toClient());
  } catch (err) {
    if (err.name === 'CastError') return res.status(404).json({ message: 'Session not found.' });
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { roleId, role, topic = '', answers } = req.body || {};
    if (!roleId || !role) {
      return res.status(400).json({ message: 'roleId and role are required.' });
    }
    if (!Array.isArray(answers) || answers.length === 0 || answers.length > 20) {
      return res.status(400).json({ message: 'Send between 1 and 20 answers.' });
    }

    const cleaned = answers.map((a) => ({
      questionId: String(a.questionId || ''),
      type: a.type === 'code' ? 'code' : 'voice',
      question: String(a.question || '').slice(0, 1000),
      answer: String(a.answer || '').slice(0, 5000),
      code: String(a.code || '').slice(0, 10000),
      testsPassed: Number(a.testsPassed) || 0,
      testsTotal: Number(a.testsTotal) || 0,
    }));

    const scored = await scoreInterview({ role, answers: cleaned });

    const session = await Session.create({
      user: req.userId,
      roleId,
      role,
      topic: topic || `${role} mock interview`,
      answers: cleaned,
      ...scored,
    });

    res.status(201).json(session.toClient());
  } catch (err) {
    next(err);
  }
});

export default router;
