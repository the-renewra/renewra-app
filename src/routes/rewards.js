import express from 'express';
import { getRewards, redeemReward } from '../controllers/routineController.js';
import auth from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { redeemSchema } from '../utils/validationSchemas.js';
const router = express.Router();

// GET /api/rewards/:userId
router.get('/:userId', auth, getRewards);
// POST /api/redeem
router.post('/redeem', auth, validate(redeemSchema), redeemReward);

export default router;
