import { Response, NextFunction } from 'express';
import { Competition } from '../models/Competition';
import { logActivity } from '../utils/logger';

/**
 * GET all active competitions
 */
export const getCompetitions = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const competitions = await Competition.find({ isActive: true });
    return res.json({ success: true, data: competitions });
  } catch (error) {
    next(error);
  }
};

/**
 * GET single competition by ID
 */
export const getCompetitionById = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const competition = await Competition.findById(id);
    if (!competition) {
      return res.status(404).json({ success: false, message: 'Competition not found.' });
    }
    return res.json({ success: true, data: competition });
  } catch (error) {
    next(error);
  }
};

/**
 * POST create competition (Editor/Admin)
 */
export const createCompetition = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { name, type, country, season, logo, isActive } = req.body;

    if (!name || !type || !season || !logo) {
      return res.status(400).json({ success: false, message: 'Competition name, type, season, and logo are required.' });
    }

    const newComp = await Competition.create({
      name,
      type,
      country: country || 'Nigeria',
      season,
      logo,
      isActive: isActive !== undefined ? isActive : true,
      createdBy: req.user.id
    });

    await logActivity({
      user: req.user.id,
      action: 'CREATE_COMPETITION',
      targetModel: 'Competition',
      targetId: newComp._id,
      details: `Created competition: ${name} (${season})`,
      ip: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Competition created successfully.',
      data: newComp
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT update competition (Editor/Admin)
 */
export const updateCompetition = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const updateBody = req.body;

    const competition = await Competition.findById(id);
    if (!competition) {
      return res.status(404).json({ success: false, message: 'Competition not found.' });
    }

    const updated = await Competition.findByIdAndUpdate(id, updateBody, { new: true });

    await logActivity({
      user: req.user.id,
      action: 'UPDATE_COMPETITION',
      targetModel: 'Competition',
      targetId: id,
      details: `Modified competition: ${competition.name} (${competition.season})`,
      ip: req.ip
    });

    return res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE competition (Admin only)
 */
export const deleteCompetition = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const competition = await Competition.findById(id);
    if (!competition) {
      return res.status(404).json({ success: false, message: 'Competition not found.' });
    }

    await Competition.findByIdAndDelete(id);

    await logActivity({
      user: req.user.id,
      action: 'DELETE_COMPETITION',
      targetModel: 'Competition',
      targetId: id,
      details: `Purged competition: ${competition.name}`,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: 'Competition successfully purged.'
    });
  } catch (error) {
    next(error);
  }
};
