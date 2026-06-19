import { Response, NextFunction } from 'express';
import { Standing } from '../models/Standing';
import { logActivity } from '../utils/logger';

/**
 * GET standings table for a specific competition
 */
export const getStandingsByCompetition = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { competitionId } = req.params;
    let standing = await Standing.findOne({ competition: competitionId });

    if (!standing) {
      // Return a blank structure gracefully so the client can generate columns easily
      return res.json({
        success: true,
        data: {
          competition: competitionId,
          season: '2024/25',
          entries: []
        }
      });
    }

    return res.json({ success: true, data: standing });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT update/replace full standings entries table
 */
export const updateStandings = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { competitionId } = req.params;
    const { season, entries } = req.body;

    if (!season || !Array.isArray(entries)) {
      return res.status(400).json({ success: false, message: 'Valid league season and structural entries list are required.' });
    }

    // Sort entries by position to enforce correct sorting
    const sortedEntries = entries.map((entry: any, i: number) => ({
      position: entry.position || i + 1,
      team: entry.team,
      played: Number(entry.played) || 0,
      won: Number(entry.won) || 0,
      drawn: Number(entry.drawn) || 0,
      lost: Number(entry.lost) || 0,
      goalsFor: Number(entry.goalsFor) || 0,
      goalsAgainst: Number(entry.goalsAgainst) || 0,
      points: Number(entry.points) || 0,
    })).sort((a, b) => {
      // Prioritize points, then goal difference, then goals scored
      if (b.points !== a.points) return b.points - a.points;
      const gdB = b.goalsFor - b.goalsAgainst;
      const gdA = a.goalsFor - a.goalsAgainst;
      if (gdB !== gdA) return gdB - gdA;
      return b.goalsFor - a.goalsFor;
    });

    // Re-assign positions after correct sorting
    sortedEntries.forEach((entry, index) => {
      entry.position = index + 1;
    });

    let standing = await Standing.findOne({ competition: competitionId });

    if (!standing) {
      standing = await Standing.create({
        competition: competitionId,
        season,
        entries: sortedEntries,
        updatedBy: req.user.id
      });
    } else {
      standing = await Standing.findByIdAndUpdate(
        standing._id,
        { season, entries: sortedEntries, updatedBy: req.user.id },
        { new: true }
      );
    }

    await logActivity({
      user: req.user.id,
      action: 'UPDATE_STANDINGS',
      targetModel: 'Standing',
      targetId: standing._id,
      details: `Re-calculated standing table for Competition: ${competitionId}`,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: 'Standings adjusted and re-sorted successfully.',
      data: standing
    });
  } catch (error) {
    next(error);
  }
};
