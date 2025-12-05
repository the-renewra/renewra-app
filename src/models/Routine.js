import mongoose from 'mongoose';
const { Schema } = mongoose;

const RoutineSchema = new Schema({
	name: { type: String, required: true },
	description: { type: String },
	season: { type: String, required: true },
	isActive: { type: Boolean, default: true },
	recommendedFor: [{ type: Schema.Types.ObjectId, ref: 'User' }],
	aiTags: [{ type: String }],
	metadata: { type: Object, default: {} },
	createdAt: { type: Date, default: Date.now },
	updatedAt: { type: Date, default: Date.now }
});

RoutineSchema.index({ season: 1 });

const Routine = mongoose.model('Routine', RoutineSchema);
export default Routine;
