import express from 'express';
import { getLeaderboard } from '../controllers/routineController.js';
import auth from '../middlewares/auth.js';
const router = express.Router();

// GET /api/leaderboard?season=fall
router.get('/', auth, getLeaderboard);

export default router;
