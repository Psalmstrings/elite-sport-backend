import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { generateAccessToken, generateRefreshToken } from '../utils/generateToken';
import { logActivity } from '../utils/logger';

const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'elite_sport_jwt_refresh_secret_key_88';

/**
 * Register a new editor or admin account (Admin only)
 */
export const register = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, and password.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'A user account with this email already exists.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || 'editor',
      isActive: true,
      lastLogin: null
    });

    // Log the registration activity
    await logActivity({
      user: req.user ? req.user.id : newUser._id,
      action: 'REGISTER_USER',
      targetModel: 'User',
      targetId: newUser._id,
      details: `Created new user account: ${name} (${newUser.role})`,
      ip: req.ip
    });

    const userObj = newUser.toObject ? newUser.toObject() : JSON.parse(JSON.stringify(newUser));
    delete userObj.password;

    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      data: userObj,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Log in to user session
 */
export const login = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. User not found.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account is deactivated. Please contact an admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Password invalid.' });
    }

    // Update lastLogin
    const now = new Date();
    await User.findByIdAndUpdate(user._id, { lastLogin: now });

    // Generate tokens
    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id, user.role);

    const isProd = process.env.NODE_ENV === 'production';
    // Save refresh token in HttpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax', // sameSite: 'none' requires secure: true
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // Log login activity
    await logActivity({
      user: user._id,
      action: 'LOGIN',
      targetModel: 'User',
      targetId: user._id,
      details: `${user.name} logged in successfully`,
      ip: req.ip
    });

    const userObj = user.toObject ? user.toObject() : JSON.parse(JSON.stringify(user));
    userObj.lastLogin = now;
    delete userObj.password;

    return res.json({
      success: true,
      message: 'Login successful.',
      data: {
        user: userObj,
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Refresh expired access token
 */
export const refresh = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
  try {
    let token = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!token) {
      return res.status(400).json({ success: false, message: 'Refresh token is required.' });
    }

    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_REFRESH_SECRET);
    } catch (_) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }

    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'User is inactive or deleted.' });
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const newRefreshToken = generateRefreshToken(user._id, user.role);

    const isProd = process.env.NODE_ENV === 'production';
    // Set new refresh token cookie
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      success: true,
      data: {
        accessToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Log out and clear refresh cookie
 */
export const logout = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    if (req.user) {
      await logActivity({
        user: req.user.id,
        action: 'LOGOUT',
        targetModel: 'User',
        targetId: req.user.id,
        details: `${req.user.name} logged out`,
        ip: req.ip
      });
    }

    const isProd = process.env.NODE_ENV === 'production';
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
    });

    return res.json({
      success: true,
      message: 'Logged out successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Me - get user profile
 */
export const me = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    // Middleware already attached user to req.user
    const user = req.user.toObject ? req.user.toObject() : JSON.parse(JSON.stringify(req.user));
    delete user.password;

    return res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};
