import mongoose from 'mongoose';
const { Schema } = mongoose;

const ProgressSchema = new Schema({
  season: { type: String, required: true },
  xp: { type: Number, default: 0 },
  streak: { type: Number, default: 0 },
  badges: [{ type: String }],
  routinesCompleted: [{
    routineId: { type: Schema.Types.ObjectId, ref: 'Routine' },
    completedAt: { type: Date, default: Date.now }
  }]
}, { _id: false });

const PreferencesSchema = new Schema({
  theme: { type: String, default: 'default' },
  notifications: { type: Boolean, default: true },
  language: { type: String, default: 'en' }
}, { _id: false });

const SeasonalUnlockSchema = new Schema({
  season: { type: String, required: true },
  unlockedAt: { type: Date, default: Date.now }
}, { _id: false });

const UserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }, // hashed, not required for OAuth
  preferences: { type: PreferencesSchema, default: () => ({}) },
  progress: [ProgressSchema],
  seasonalUnlocks: [SeasonalUnlockSchema],
  createdAt: { type: Date, default: Date.now }
});

UserSchema.index({ email: 1 });
const User = mongoose.model('User', UserSchema);
export default User;
