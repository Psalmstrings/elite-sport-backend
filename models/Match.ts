import mongoose from 'mongoose';

export interface IMatch {
  _id: string;
  competition: any; // Ref 'Competition'
  homeTeam: {
    name: string;
    badge: string; // emoji or Cloudinary URL or Local Upload path
    score: number | null;
  };
  awayTeam: {
    name: string;
    badge: string;
    score: number | null;
  };
  status: 'scheduled' | 'live' | 'halftime' | 'fulltime' | 'postponed' | 'cancelled';
  matchDate: string | Date;
  venue: string;
  minute: number; // For live in-play matches
  label?: string; // e.g. "Derby Clash", "AFCON Rematch"
  isFeatured: boolean;
  createdBy: any; // Ref 'User'
  updatedBy?: any; // Ref 'User'
  createdAt: string | Date;
  updatedAt: string | Date;
}

const MatchSchema = new mongoose.Schema({
  _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  competition: { type: String, ref: 'Competition', required: true },
  homeTeam: {
    name: { type: String, required: true },
    badge: { type: String, required: true },
    score: { type: Number, default: null }
  },
  awayTeam: {
    name: { type: String, required: true },
    badge: { type: String, required: true },
    score: { type: Number, default: null }
  },
  status: {
    type: String,
    enum: ['scheduled', 'live', 'halftime', 'fulltime', 'postponed', 'cancelled'],
    default: 'scheduled'
  },
  matchDate: { type: Date, required: true },
  venue: { type: String, required: true },
  minute: { type: Number, default: 0 },
  label: { type: String },
  isFeatured: { type: Boolean, default: false },
  createdBy: { type: String, ref: 'User', required: true },
  updatedBy: { type: String, ref: 'User' }
}, { timestamps: true });

export const Match = mongoose.models.Match || mongoose.model('Match', MatchSchema);
