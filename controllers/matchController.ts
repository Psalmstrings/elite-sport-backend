import fs from 'fs';
import path from 'path';
import { Response, NextFunction } from 'express';
import { Match } from '../models/Match';
import { logActivity } from '../utils/logger';
import { paginate } from '../utils/paginate';
import { isMongo } from '../config/db';
import { notifyScoreUpdate, notifyMatchStatusChange } from '../sockets/scoreSocket';

/**
 * GET all matches with filter and pagination
 */
export const getMatches = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { status, competitionId, date, page = 1, limit = 20 } = req.query;

    const dataFetcher = async () => {
      const filter: any = {};
      if (status) filter.status = status;
      if (competitionId) filter.competition = competitionId;

      let allMatches;
      if (isMongo) {
        allMatches = await Match.find(filter).populate('competition').sort({ matchDate: -1 });
      } else {
        allMatches = await Match.find(filter);
      }

      // Date filtering if required
      if (date) {
        const checkDate = new Date(date as string).toDateString();
        allMatches = allMatches.filter((match: any) => {
          return new Date(match.matchDate).toDateString() === checkDate;
        });
      }

      // Populate manually for Local DB, Mongoose supports it via find().populate()
      const queryArr = allMatches as any;
      if (!isMongo) {
        if (typeof queryArr.populate === 'function') {
          queryArr.populate('competition');
        }
        // Sort matches (most recent or upcoming match date first)
        queryArr.sort({ matchDate: -1 });
      }
      
      return queryArr;
    };

    const result = await paginate(dataFetcher, page, limit);
    return res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * GET live matches
 */
export const getLiveMatches = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const matches = await Match.find({ status: { $in: ['live', 'halftime'] } });
    if (typeof (matches as any).populate === 'function') {
      (matches as any).populate('competition');
    }
    return res.json({ success: true, data: matches });
  } catch (error) {
    next(error);
  }
};

/**
 * GET upcoming matches (next 7 days)
 */
export const getUpcomingMatches = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const now = new Date();
    const next7Days = new Date();
    next7Days.setDate(now.getDate() + 7);

    let matches;
    if (isMongo) {
      matches = await Match.find({ status: 'scheduled' }).populate('competition').sort({ matchDate: 1 });
    } else {
      matches = await Match.find({ status: 'scheduled' });
    }

    // Filter within next 7 days
    matches = matches.filter((m: any) => {
      const mDate = new Date(m.matchDate);
      return mDate >= now && mDate <= next7Days;
    });

    if (!isMongo && typeof (matches as any).populate === 'function') {
      (matches as any).populate('competition');
      (matches as any).sort({ matchDate: 1 });
    }

    return res.json({ success: true, data: matches });
  } catch (error) {
    next(error);
  }
};

/**
 * GET featured match
 */
export const getFeaturedMatch = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const matches = await Match.find({ isFeatured: true });
    
    let featured = matches[0] || null;
    
    // Fallback if none featured
    if (!featured) {
      const allMatches = await Match.find();
      if (allMatches.length > 0) {
        featured = allMatches[0];
      }
    }

    if (featured) {
      const p = QuerySinglePopulate(featured, 'competition');
      return res.json({ success: true, data: p });
    }

    return res.json({ success: true, data: null });
  } catch (error) {
    next(error);
  }
};

/**
 * GET single match by ID
 */
export const getMatchById = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const match = await Match.findById(id);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const p = QuerySinglePopulate(match, 'competition');
    return res.json({ success: true, data: p });
  } catch (error) {
    next(error);
  }
};

/**
 * POST create match (Editor/Admin only)
 */
export const createMatch = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { competition, homeTeam, awayTeam, status, matchDate, venue, label, isFeatured, minute } = req.body;

    if (!competition || !homeTeam?.name || !awayTeam?.name || !matchDate || !venue) {
      return res.status(400).json({ success: false, message: 'Invalid payload. Verify all mandatory match elements are present.' });
    }

    const newMatch = await Match.create({
      competition,
      homeTeam: {
        name: homeTeam.name,
        badge: homeTeam.badge || '⚽', // Default badge if not provided
        score: homeTeam.score !== undefined ? homeTeam.score : null
      },
      awayTeam: {
        name: awayTeam.name,
        badge: awayTeam.badge || '⚽', // Default badge if not provided
        score: awayTeam.score !== undefined ? awayTeam.score : null
      },
      status: status || 'scheduled',
      matchDate: new Date(matchDate).toISOString(),
      venue,
      minute: minute || 0,
      label,
      isFeatured: !!isFeatured,
      createdBy: req.user.id
    });

    // Populate competition
    const populated = QuerySinglePopulate(newMatch, 'competition');

    await logActivity({
      user: req.user.id,
      action: 'CREATE_MATCH',
      targetModel: 'Match',
      targetId: newMatch._id,
      details: `Created match: ${homeTeam.name} vs ${awayTeam.name} (${label || 'fixture'})`,
      ip: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Match created successfully.',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT update match (Editor/Admin only)
 */
export const updateMatch = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const updateBody = req.body;

    const original = await Match.findById(id);
    if (!original) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const payload = {
      ...updateBody,
      updatedBy: req.user.id
    };

    const updated = await Match.findByIdAndUpdate(id, payload, { new: true });
    const populated = QuerySinglePopulate(updated, 'competition');

    await logActivity({
      user: req.user.id,
      action: 'UPDATE_MATCH',
      targetModel: 'Match',
      targetId: id,
      details: `Modified match details: ${populated.homeTeam.name} vs ${populated.awayTeam.name}`,
      ip: req.ip
    });

    // If status changed, notify clients
    if (original.status !== populated.status) {
      notifyMatchStatusChange(populated._id, populated.status);
    }

    return res.json({
      success: true,
      message: 'Match details updated.',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH update score and minute only (Editor/Admin)
 * Triggers socket real-time emit
 */
export const updateScore = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const { homeScore, awayScore, minute, status } = req.body;

    if (homeScore === undefined || awayScore === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide both homeScore and awayScore.' });
    }

    const matchObj = await Match.findById(id);
    if (!matchObj) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const updateFields: any = {
      'homeTeam.score': homeScore,
      'awayTeam.score': awayScore,
      minute: minute !== undefined ? Number(minute) : matchObj.minute,
      updatedBy: req.user.id
    };

    if (status) {
      updateFields.status = status;
    }

    const updatedMatch = await Match.findByIdAndUpdate(id, updateFields, { new: true });
    const populatedMatch = QuerySinglePopulate(updatedMatch, 'competition');

    // Trigger Socket.io score update
    notifyScoreUpdate(
      populatedMatch._id,
      populatedMatch.homeTeam.score,
      populatedMatch.awayTeam.score,
      populatedMatch.minute,
      populatedMatch.status
    );

    // If status evolved, also trigger status event
    if (matchObj.status !== populatedMatch.status) {
      notifyMatchStatusChange(populatedMatch._id, populatedMatch.status);
    }

    // Log Activity
    await logActivity({
      user: req.user.id,
      action: 'UPDATED_SCORE',
      targetModel: 'Match',
      targetId: id,
      details: `${populatedMatch.homeTeam.name} ${homeScore} - ${awayScore} ${populatedMatch.awayTeam.name} (${populatedMatch.minute}')`,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: 'Score successfully logged and published in real-time.',
      data: populatedMatch
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH update match status only (Editor/Admin)
 */
export const updateStatus = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'Status property is required.' });
    }

    const matchObj = await Match.findById(id);
    if (!matchObj) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    const updated = await Match.findByIdAndUpdate(id, { status, updatedBy: req.user.id }, { new: true });
    const populated = QuerySinglePopulate(updated, 'competition');

    notifyMatchStatusChange(populated._id, populated.status);

    await logActivity({
      user: req.user.id,
      action: 'UPDATED_STATUS',
      targetModel: 'Match',
      targetId: id,
      details: `Status for ${populated.homeTeam.name} vs ${populated.awayTeam.name} shifted to ${status}`,
      ip: req.ip
    });

    return res.json({
      success: true,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE match (Admin only)
 */
export const deleteMatch = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const match = await Match.findById(id);
    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found.' });
    }

    await Match.findByIdAndDelete(id);

    await logActivity({
      user: req.user.id,
      action: 'DELETE_MATCH',
      targetModel: 'Match',
      targetId: id,
      details: `Deleted match: ${match.homeTeam.name} vs ${match.awayTeam.name}`,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: 'Match successfully purged from logs.'
    });
  } catch (error) {
    next(error);
  }
};

// Private helper to populate single local model item
function QuerySinglePopulate(item: any, pathName: string): any {
  if (!item) return null;
  if (isMongo) return item; // Mongoose handles its own population or returns documents

  const cloned = JSON.parse(JSON.stringify(item));
  
  if (pathName === 'competition' && cloned.competition) {
    const compFile = path.join(process.cwd(), 'data', 'Competition.json');
    if (fs.existsSync(compFile)) {
      const comps = JSON.parse(fs.readFileSync(compFile, 'utf-8'));
      const found = comps.find((c: any) => c._id === String(cloned.competition._id || cloned.competition));
      if (found) cloned.competition = found;
    }
  }
  return cloned;
}
