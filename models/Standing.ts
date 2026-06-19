import mongoose from 'mongoose';

export interface IStandingEntry {
  position: number;
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface IStanding {
  _id: string;
  competition: any; // Ref 'Competition'
  season: string;
  entries: IStandingEntry[];
  updatedBy: any; // Ref 'User'
  updatedAt: string | Date;
}

const StandingSchema = new mongoose.Schema({
  _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  competition: { type: String, ref: 'Competition', required: true },
  season: { type: String, required: true },
  entries: [
    {
      position: { type: Number, required: true },
      team: { type: String, required: true },
      played: { type: Number, default: 0 },
      won: { type: Number, default: 0 },
      drawn: { type: Number, default: 0 },
      lost: { type: Number, default: 0 },
      goalsFor: { type: Number, default: 0 },
      goalsAgainst: { type: Number, default: 0 },
      points: { type: Number, default: 0 }
    }
  ],
  updatedBy: { type: String, ref: 'User', required: true }
}, { timestamps: { createdAt: false, updatedAt: true } });

export const Standing = mongoose.models.Standing || mongoose.model('Standing', StandingSchema);
