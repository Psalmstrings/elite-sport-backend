import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'elite_sport_jwt_secret_primary_key_99';

export const auth = async (req: any, res: Response, next: NextFunction): Promise<any> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication required. No credentials provided.' });
    }

    const token = authHeader.split(' ')[1];
    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err: any) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Token expired. Please refresh your session.', isExpired: true });
      }
      return res.status(401).json({ success: false, message: 'Unauthorized. Invalid request credentials.' });
    }

    // Load user to check role and if active
    const userDoc = await User.findById(decoded.id);
    if (!userDoc) {
      return res.status(401).json({ success: false, message: 'Unauthorized. User account not found.' });
    }

    if (!userDoc.isActive) {
      return res.status(403).json({ success: false, message: 'Access Denied. This user account occupies a deactivated status.' });
    }

    req.user = {
      id: userDoc._id,
      role: userDoc.role,
      name: userDoc.name,
      email: userDoc.email
    };

    next();
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal Authentication Error' });
  }
};
