import mongoose from 'mongoose';

export interface INews {
  _id: string;
  title: string;
  slug: string; // Unique, auto slugified
  category: 'exclusive' | 'transfer' | 'npfl' | 'super-eagles' | 'gist' | 'analysis';
  summary: string;
  body: string; // Rich article (Markdown or HTML)
  image: string; // Cloudinary URL or Local Upload path
  isPublished: boolean;
  publishedAt?: string | Date;
  author: any; // Ref 'User'
  tags: string[];
  views: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

const NewsSchema = new mongoose.Schema({
  _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  category: {
    type: String,
    enum: ['exclusive', 'transfer', 'npfl', 'super-eagles', 'gist', 'analysis'],
    required: true
  },
  summary: { type: String, required: true },
  body: { type: String, required: true },
  image: { type: String, required: true },
  isPublished: { type: Boolean, default: false },
  publishedAt: { type: Date },
  author: { type: String, ref: 'User', required: true },
  tags: [{ type: String }],
  views: { type: Number, default: 0 }
}, { timestamps: true });

export const News = mongoose.models.News || mongoose.model('News', NewsSchema);
