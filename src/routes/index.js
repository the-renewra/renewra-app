import express from 'express';
import authController from '../controllers/authController.js';
const router = express.Router();

// Health check endpoint
router.get('/api/health', (req, res) => res.status(200).json({ status: 'ok' }));

router.post('/api/auth/register', authController.register);
router.post('/api/auth/login', authController.login);
router.post('/api/auth/oauth', authController.oauth);

// TODO: Mount /api/routines, /api/rewards, etc.

export default router;
