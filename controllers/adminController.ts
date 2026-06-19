import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Match } from '../models/Match';
import { News } from '../models/News';
import { ActivityLog } from '../models/ActivityLog';
import { logActivity } from '../utils/logger';
import { paginate } from '../utils/paginate';
import { isMongo } from '../config/db';

/**
 * GET list of all registered editorial profiles
 */
export const getUsers = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const list = await User.find();
    // Strip passwords before transmission
    const cleaned = list.map((user: any) => {
      const u = user.toObject ? user.toObject() : JSON.parse(JSON.stringify(user));
      delete u.password;
      return u;
    });

    return res.json({ success: true, data: cleaned });
  } catch (error) {
    next(error);
  }
};

/**
 * POST create a new system user
 */
export const createUser = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, and password.' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'A user with this email already exists.' });
    }

    // Hash the initial password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'editor',
      isActive: true
    });

    await logActivity({
      user: req.user.id,
      action: 'CREATE_USER',
      targetModel: 'User',
      targetId: newUser._id,
      details: `Created new ${newUser.role} account: ${newUser.name} (${newUser.email})`,
      ip: req.ip
    });

    const userObj = newUser.toObject ? newUser.toObject() : JSON.parse(JSON.stringify(newUser));
    delete userObj.password;

    return res.status(201).json({ success: true, message: 'User created successfully.', data: userObj });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH toggle active status of User Editor
 */
export const toggleUserStatus = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    const userToToggle = await User.findById(id);

    if (!userToToggle) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    if (String(userToToggle._id) === String(req.user.id)) {
      return res.status(400).json({ success: false, message: 'Admins cannot lock or toggle their own status.' });
    }

    // Use the provided isActive state from body if it exists, otherwise toggle
    const nextStatus = typeof isActive === 'boolean' ? isActive : !userToToggle.isActive;
    await User.findByIdAndUpdate(id, { isActive: nextStatus });

    await logActivity({
      user: req.user.id,
      action: nextStatus ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      targetModel: 'User',
      targetId: id,
      details: `${nextStatus ? 'Activated' : 'Suspended'} user profile: ${userToToggle.name} (${userToToggle.email})`,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: `User successfully ${nextStatus ? 'activated' : 'deactivated'}.`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH alter user privilege level / role
 */
export const updateUserRole = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role || !['admin', 'editor'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid or missing role parameter.' });
    }

    const checkUser = await User.findById(id);
    if (!checkUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    await User.findByIdAndUpdate(id, { role });

    await logActivity({
      user: req.user.id,
      action: 'UPDATE_USER_ROLE',
      targetModel: 'User',
      targetId: id,
      details: `Transitioned role for ${checkUser.name} to ${role}`,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: `User role transitioned to ${role} successfully.`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE editor account
 */
export const deleteUser = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { id } = req.params;
    const u = await User.findById(id);
    if (!u) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    if (String(u._id) === String(req.user.id)) {
      return res.status(400).json({ success: false, message: 'Admins cannot delete their own profile.' });
    }

    await User.findByIdAndDelete(id);

    await logActivity({
      user: req.user.id,
      action: 'DELETE_USER',
      targetModel: 'User',
      targetId: id,
      details: `Permanently removed user account: ${u.name} (${u.email})`,
      ip: req.ip
    });

    return res.json({
      success: true,
      message: 'User profile deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET Paginated and Filterable Activity Logs Feed
 */
export const getActivityLogs = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { page = 1, limit = 20, user, action } = req.query;

    const dataFetcher = async () => {
      const filter: any = {};
      if (user) filter.user = user;
      if (action) filter.action = action;

      let logs;
      if (isMongo) {
        logs = await ActivityLog.find(filter).populate('user').sort({ createdAt: -1 });
      } else {
        logs = await ActivityLog.find(filter);
        if (typeof (logs as any).populate === 'function') {
          (logs as any).populate('user');
        }
        // Latest first
        (logs as any).sort({ createdAt: -1 });
      }

      return logs;
    };

    const result = await paginate(dataFetcher, page, limit);
    return res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * GET aggregate CMS stats counter dashboard
 */
export const getAdminStats = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const totalMatches = await Match.countDocuments();
    const liveMatches = await Match.countDocuments({ status: { $in: ['live', 'halftime'] } });
    
    // Scheduled today
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    
    // Custom filter for matches scheduled today
    const matchesList = await Match.find({ status: 'scheduled' });
    const scheduledToday = matchesList.filter((m: any) => {
      const d = new Date(m.matchDate);
      return d >= startOfToday && d <= endOfToday;
    }).length;

    const publishedArticles = await News.countDocuments({ isPublished: true });
    const draftArticles = await News.countDocuments({ isPublished: false });
    
    const totalEditors = await User.countDocuments({ role: 'editor' });

    // Last 10 activity logs
    let recentLogs: any[];
    if (isMongo) {
      recentLogs = await ActivityLog.find({}).populate('user').sort({ createdAt: -1 }).limit(10);
    } else {
      recentLogs = await ActivityLog.find({});
      recentLogs.populate('user').sort({ createdAt: -1 });
    }
    const slicedLogs = recentLogs.slice(0, 10);

    return res.json({
      success: true,
      data: {
        totalMatches,
        liveMatches,
        scheduledToday,
        publishedArticles,
        draftArticles,
        totalEditors,
        recentLogs: slicedLogs
      }
    });
  } catch (error) {
    next(error);
  }
};
