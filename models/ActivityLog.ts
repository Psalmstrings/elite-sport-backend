import mongoose from 'mongoose';

export interface IActivityLog {
  _id: string;
  user: any; // Ref 'User'
  action: string; // e.g. "UPDATED_SCORE", "PUBLISHED_NEWS"
  targetModel?: string; // e.g. "Match", "News"
  targetId?: any;
  details: string; // human-readable summary
  ip?: string;
  createdAt: string | Date;
}

const ActivityLogSchema = new mongoose.Schema({
  _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  user: { type: String, ref: 'User', required: true },
  action: { type: String, required: true },
  targetModel: { type: String },
  targetId: { type: String },
  details: { type: String, required: true },
  ip: { type: String }
}, { timestamps: { createdAt: true, updatedAt: false } });

export const ActivityLog = mongoose.models.ActivityLog || mongoose.model('ActivityLog', ActivityLogSchema);
