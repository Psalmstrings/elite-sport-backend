import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'elite_sport_jwt_secret_primary_key_99';

/**
 * Middleware to protect routes and verify JWT
 */
export const protect = async (req: any, res: Response, next: NextFunction) => {
  let token;

  // Check for token in Authorization header (Bearer token)
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized: No token provided.' });
  }

  try {
    // Verify token
    const decoded: any = jwt.verify(token, JWT_SECRET);

    // Get user from database and attach to request (excluding password)
    req.user = await User.findById(decoded.id).select('-password');
    
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authorized: User no longer exists.' });
    }

    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Not authorized: Token expired or invalid.' });
  }
};

/**
 * Middleware to restrict access based on user roles
 */
export const authorize = (...roles: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: `Forbidden: Access denied for role '${req.user?.role || 'unknown'}'` 
      });
    }
    next();
  };
};

// Aliases for router compatibility
export const auth = protect;
export const role = authorize;