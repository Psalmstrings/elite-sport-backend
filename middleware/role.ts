import { Response, NextFunction } from 'express';

export const role = (...allowedRoles: string[]) => {
  return (req: any, res: Response, next: NextFunction): any => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: `Access Forbidden. Requires one of: [${allowedRoles.join(', ')}] roles.` });
    }

    next();
  };
};
