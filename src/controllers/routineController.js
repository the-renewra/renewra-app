import User from '../models/User.js';
import Routine from '../models/Routine.js';
import axios from 'axios';
import { getSeason } from '../utils/seasonalDetector.js';
import OpenAI from 'openai';
import tf from '@tensorflow/tfjs';
import redis from 'redis';
import { v4 as uuidv4 } from 'uuid';

const redisClient = redis.createClient({ url: process.env.REDIS_URL });
redisClient.connect();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// POST /api/routines/completeRoutine
export const completeRoutine = async (req, res, next) => {
	try {
		const { userId, routineId, timestamp } = req.body;
		const user = await User.findById(userId);
		if (!user) return res.status(404).json({ status: 404, message: 'User not found' });
		const season = getSeason(new Date(timestamp));
		let progress = user.progress.find(p => p.season === season);
		if (!progress) {
			progress = { season, xp: 0, streak: 0, badges: [], routinesCompleted: [] };
			user.progress.push(progress);
		}
		// Check for duplicate completion (offline batch conflict resolution)
		if (progress.routinesCompleted.some(rc => rc.routineId.toString() === routineId)) {
			return res.status(409).json({ status: 409, message: 'Routine already completed' });
		}
		progress.xp += 10;
		progress.streak += 1;
		progress.routinesCompleted.push({ routineId, completedAt: timestamp });
		await user.save();
		// Emit real-time update
		req.app.get('io').emit('progressUpdate', { userId, season, xp: progress.xp, streak: progress.streak });
		res.json({ status: 200, xp: progress.xp, streak: progress.streak });
	} catch (err) { next(err); }
};

// GET /api/leaderboard?season=fall
export const getLeaderboard = async (req, res, next) => {
	try {
		const { season = getSeason(new Date()) } = req.query;
		const users = await User.aggregate([
			{ $unwind: '$progress' },
			{ $match: { 'progress.season': season } },
			{ $project: { email: 1, xp: '$progress.xp', streak: '$progress.streak' } },
			{ $sort: { xp: -1, streak: -1 } },
			{ $limit: 100 }
		]);
		res.json({ status: 200, leaderboard: users.map(u => ({ id: u._id, xp: u.xp, streak: u.streak })) });
	} catch (err) { next(err); }
};

// GET /api/theme/:userId?date=...
export const getTheme = async (req, res, next) => {
	try {
		const { userId } = req.params;
		const { date } = req.query;
		const cacheKey = `theme:${userId}:${date || ''}`;
		let theme = await redisClient.get(cacheKey);
		if (theme) return res.json({ status: 200, theme: JSON.parse(theme), cached: true });
		// Fallback: compute theme
		const user = await User.findById(userId);
		if (!user) return res.status(404).json({ status: 404, message: 'User not found' });
		const season = getSeason(date ? new Date(date) : new Date());
		theme = { season, color: season === 'fall' ? 'orange' : 'blue' };
		await redisClient.set(cacheKey, JSON.stringify(theme), { EX: 86400 });
		res.json({ status: 200, theme, cached: false });
	} catch (err) { next(err); }
};

// GET /api/routines/recommend/:userId?season=...
export const recommendRoutine = async (req, res, next) => {
	try {
		const { userId } = req.params;
		const { season } = req.query;
		// ML personalization (placeholder)
		// In production, use TensorFlow.js to recommend routines based on user data
		const routines = await Routine.find({ season: season || getSeason(new Date()), isActive: true });
		res.json({ status: 200, recommendations: routines });
	} catch (err) { next(err); }
};

// POST /api/routines/analyzeQuiz
export const analyzeQuiz = async (req, res, next) => {
	try {
		const { userId, quiz } = req.body;
		// Rate limit: 10 req/min/user (handled at route/middleware)
		const prompt = `Analyze this quiz and suggest improvements: ${JSON.stringify(quiz)}`;
		const completion = await openai.chat.completions.create({
			model: 'gpt-4o',
			messages: [{ role: 'user', content: prompt }]
		});
		// Update user model transactionally (placeholder)
		await User.findByIdAndUpdate(userId, { $set: { 'preferences.lastQuizAnalysis': new Date() } });
		res.json({ status: 200, analysis: completion.choices[0].message.content });
	} catch (err) { next(err); }
};

// POST /api/routines/shareBadge
export const shareBadge = async (req, res, next) => {
	try {
		const { userId, badge } = req.body;
		// Generate metadata-embedded URL (placeholder)
		const url = `https://reset.app/share/badge/${userId}/${badge}?meta=${Buffer.from(JSON.stringify({ badge })).toString('base64')}`;
		res.json({ status: 200, url });
	} catch (err) { next(err); }
};

// GET /api/rewards/:userId
export const getRewards = async (req, res, next) => {
	try {
		const { userId } = req.params;
		// List available unlocks (placeholder)
		const user = await User.findById(userId);
		if (!user) return res.status(404).json({ status: 404, message: 'User not found' });
		res.json({ status: 200, rewards: user.seasonalUnlocks });
	} catch (err) { next(err); }
};

// POST /api/rewards/redeem
export const redeemReward = async (req, res, next) => {
	try {
		const { userId, rewardId } = req.body;
		const user = await User.findById(userId);
		if (!user) return res.status(404).json({ status: 404, message: 'User not found' });
		// Validate Reset Sparks balance (placeholder)
		if (user.resetSparks < 1) return res.status(400).json({ status: 400, message: 'Insufficient Reset Sparks' });
		user.resetSparks -= 1;
		user.seasonalUnlocks.push({ season: rewardId, unlockedAt: new Date() });
		await user.save();
		res.json({ status: 200, message: 'Reward redeemed' });
	} catch (err) { next(err); }
};

export default {
	completeRoutine,
	getLeaderboard,
	getTheme,
	recommendRoutine,
	analyzeQuiz,
	shareBadge,
	getRewards,
	redeemReward
};
