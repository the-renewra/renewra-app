
import express from 'express';
import { requireAuth } from '@clerk/clerk-sdk-node';

const router = express.Router();

// GET /api/profile - fetch current Clerk user info
router.get('/profile', requireAuth, (req, res) => {
	// Clerk attaches user info to req.auth
	const { userId, sessionId, getToken } = req.auth;
	res.json({ status: 200, userId, sessionId });
});

export default router;

// Clerk integration will be added here
