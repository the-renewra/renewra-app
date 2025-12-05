import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import Joi from 'joi';

const registerSchema = Joi.object({
	email: Joi.string().email().required(),
	password: Joi.string().min(6).required()
});

export const register = async (req, res, next) => {
  try {
    const { email, password, preferences } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ status: 409, message: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, password: hash, preferences });
    const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ status: 201, token, user: { id: user._id, email: user.email, preferences: user.preferences } });
  } catch (err) { next(err); }
};

const loginSchema = Joi.object({
	email: Joi.string().email().required(),
	password: Joi.string().required()
});

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ status: 401, message: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ status: 401, message: 'Invalid credentials' });
    const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ status: 200, token, user: { id: user._id, email: user.email, preferences: user.preferences } });
  } catch (err) { next(err); }
};

export const googleOAuth = async (req, res, next) => {
  // Placeholder for Google OAuth logic
  res.status(501).json({ status: 501, message: 'Google OAuth not implemented' });
};

export const appleOAuth = async (req, res, next) => {
  // Placeholder for Apple OAuth logic
  res.status(501).json({ status: 501, message: 'Apple OAuth not implemented' });
};

export default {
  register,
  login,
  googleOAuth,
  appleOAuth
};
