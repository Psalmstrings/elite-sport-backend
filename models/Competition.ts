import mongoose from 'mongoose';

export interface ICompetition {
  _id: string;
  name: string; // e.g. "NPFL", "Super Eagles - WC Qualifiers"
  type: 'league' | 'cup' | 'international';
  country: string; // default "Nigeria"
  season: string; // e.g. "2024/25"
  logo: string; // Cloudinary URL or Local Upload path
  isActive: boolean;
  createdBy: any; // Ref 'User'
  createdAt: string | Date;
}

const CompetitionSchema = new mongoose.Schema({
  _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  name: { type: String, required: true },
  type: { type: String, enum: ['league', 'cup', 'international'], required: true },
  country: { type: String, default: 'Nigeria' },
  season: { type: String, required: true },
  logo: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  createdBy: { type: String, ref: 'User', required: true }
}, { timestamps: { createdAt: true, updatedAt: false } });

export const Competition = mongoose.models.Competition || mongoose.model('Competition', CompetitionSchema);
