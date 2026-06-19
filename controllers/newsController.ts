import { Response, NextFunction } from 'express';
import { News } from '../models/News';
import { Competition } from '../models/Competition';
import { logActivity } from '../utils/logger';
import { paginate } from '../utils/paginate';
import { notifyNewArticle } from '../sockets/scoreSocket';
import { hasCloudinary, cloudinaryConfig } from '../config/cloudinary';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';

// Setup Cloudinary if credentials present
if (hasCloudinary) {
  cloudinary.config(cloudinaryConfig);
}

/**
 * Helper to generate URL safe slugs
 */
const generateUniqueSlug = async (title: string): Promise<string> => {
  let baseSlug = title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // strip special characters
    .replace(/[\s_-]+/g, '-') // collapse spaces/underscores
    .replace(/^-+|-+$/g, ''); // trim borders

  const dateStr = new Date().toISOString().split('T')[0];
  let finalSlug = `${baseSlug}-${dateStr}`;

  // Check collision
  let existing = await News.findOne({ slug: finalSlug });
  while (existing) {
    const salt = Math.random().toString(36).substring(2, 6);
    finalSlug = `${baseSlug}-${dateStr}-${salt}`;
    existing = await News.findOne({ slug: finalSlug });
  }

  return finalSlug;
};

/**
 * GET published news with pagination and category filter
 * Admin & editor can also see unpublished news if they pass query option 'drafts=true'
 */
export const getNews = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { category, page = 1, limit = 10, includeDrafts } = req.query;

    const dataFetcher = async () => {
      const filter: any = {};
      
      // Default to returning only published unless drafts is requested
      if (includeDrafts === 'true') {
        // can view drafts
      } else {
        filter.isPublished = true;
      }

      if (category) {
        filter.category = category;
      }

      const articles = await News.find(filter).populate('author').sort({ createdAt: -1 });

      return articles;
    };

    const result = await paginate(dataFetcher, page, limit);
    return res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * GET single article by slug, increments views counter
 */
export const getNewsBySlug = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { slug } = req.params;
    const article = await News.findOne({ slug }).populate('author');

    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }

    // Increment views safely
    article.views = (article.views || 0) + 1;
    await article.save();

    return res.json({ success: true, data: article });
  } catch (error) {
    next(error);
  }
};

/**
 * POST create news draft (Editor/Admin)
 */
export const createNews = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { title, category, summary, body, image, tags, isPublished } = req.body;

    if (!title || !category || !summary || !body || !image) {
      return res.status(400).json({ success: false, message: 'News title, category, summary, full body, and primary image are required.' });
    }

    const slug = await generateUniqueSlug(title);
    const publishValue = !!isPublished;
    const publishedAt = publishValue ? new Date().toISOString() : undefined;

    const article = await News.create({
      title,
      slug,
      category,
      summary,
      body,
      image,
      isPublished: publishValue,
      publishedAt,
      author: req.user.id,
      tags: tags || [],
      views: 0
    });

    await logActivity({
      user: req.user.id,
      action: publishValue ? 'PUBLISHED_NEWS' : 'CREATE_NEWS_DRAFT',
      targetModel: 'News',
      targetId: article._id,
      details: `${publishValue ? 'Published' : 'Created draft for'} article: "${title}"`,
      ip: req.ip
    });

    if (publishValue) {
      notifyNewArticle(article.slug, article.title, article.category);
    }

    return res.status(201).json({
      success: true,
      message: publishValue ? 'News published successfully.' : 'Article draft created.',
      data: article
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT update news article
 */
export const updateNews = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const { title, category, summary, body, image, tags, isPublished } = req.body;

    const original = await News.findById(id);
    if (!original) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }

    const payload: any = {
      category,
      summary,
      body,
      image,
      tags
    };

    // If title changed, re-slugify
    if (title && title !== original.title) {
      payload.title = title;
      payload.slug = await generateUniqueSlug(title);
    }

    if (isPublished !== undefined) {
      payload.isPublished = !!isPublished;
      if (isPublished && !original.isPublished) {
        payload.publishedAt = new Date().toISOString();
      }
    }

    const updated = await News.findByIdAndUpdate(id, payload, { new: true });

    await logActivity({
      user: req.user.id,
      action: 'UPDATE_NEWS',
      targetModel: 'News',
      targetId: id,
      details: `Modified article: "${updated.title}"`,
      ip: req.ip
    });

    // Notify sockets if published during this update
    if (!original.isPublished && updated.isPublished) {
      notifyNewArticle(updated.slug, updated.title, updated.category);
    }

    return res.json({
      success: true,
      message: 'Article updated successfully.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH Toggle publish state
 */
export const togglePublishNews = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const article = await News.findById(id);

    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }

    const togglePub = !article.isPublished;
    const updatePayload: any = {
      isPublished: togglePub
    };
    if (togglePub) {
      updatePayload.publishedAt = new Date().toISOString();
    }

    const updated = await News.findByIdAndUpdate(id, updatePayload, { new: true });

    await logActivity({
      user: req.user.id,
      action: togglePub ? 'PUBLISHED_NEWS' : 'UNPUBLISHED_NEWS',
      targetModel: 'News',
      targetId: id,
      details: `${togglePub ? 'Published' : 'Recalled draft for'} article: "${article.title}"`,
      ip: req.ip
    });

    if (togglePub) {
      notifyNewArticle(updated.slug, updated.title, updated.category);
    }

    return res.json({
      success: true,
      message: togglePub ? 'News article published live.' : 'News article retracted to drafts.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE news article (Admin only)
 */
export const deleteNews = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const article = await News.findById(id);
    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found.' });
    }

    await News.findByIdAndDelete(id);

    await logActivity({
      user: req.user.id,
      action: 'DELETE_NEWS',
      targetModel: 'News',
      targetId: id,
      details: `Deleted article: "${article.title}"`,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: 'News article completely deleted.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST upload news images (Handles Cloudinary OR Local Upload fallbacks)
 */
export const uploadNewsImage = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file uploaded.' });
    }

    const localFilePath = req.file.path;
    let finalizeUrl = `/uploads/${req.file.filename}`;
    
    // Default to local absolute URL for fallback
   

    if (hasCloudinary) {
      try {
        // Determine specific Cloudinary folder based on context
        const targetFolder = id === 'competition' ? 'elite-sport/competitions' : 'elite-sport/news';
        const result = await cloudinary.uploader.upload(localFilePath, {
          folder: `elite-sport/news`,
          folder: targetFolder,
        });
        finalizeUrl = result.secure_url;
        // Erase temporary file from local disk now that it's on Cloudinary
        fs.unlinkSync(localFilePath);
      } catch (cloudErr) {
        console.error('Cloudinary remote transfer failed, retaining local fallbacks:', cloudErr);
      }
    }

    // Save of news document path if id is provided and not a dummy string
    // Update document if a valid ID is provided for existing content
    if (id && id !== 'new' && id !== 'competition') {
      await News.findByIdAndUpdate(id, { image: finalizeUrl });
      // Try to update News article image
      const isUpdated = await News.findByIdAndUpdate(id, { image: finalizeUrl });
      
      if (!isUpdated) {
        // Fallback: update Competition logo if News wasn't found by that ID
        await Competition.findByIdAndUpdate(id, { logo: finalizeUrl });
      }
    }

    return res.json({
      success: true,
      message: 'Document graphic uploaded successfully.',
      data: {
        url: finalizeUrl
      }
    });
  } catch (error) {
    next(error);
  }
};
