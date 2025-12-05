const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  preferences: Joi.object().default({}),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const completeRoutineSchema = Joi.object({
  userId: Joi.string().required(),
  routineId: Joi.string().required(),
  timestamp: Joi.date().required(),
});

const analyzeQuizSchema = Joi.object({
  userId: Joi.string().required(),
  quiz: Joi.object().required(),
});

const redeemSchema = Joi.object({
  userId: Joi.string().required(),
  rewardId: Joi.string().required(),
});

module.exports = {
  registerSchema,
  loginSchema,
  completeRoutineSchema,
  analyzeQuizSchema,
  redeemSchema,
};
