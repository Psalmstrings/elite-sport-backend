import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'elite_sport_jwt_secret_primary_key_99';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'elite_sport_jwt_refresh_secret_key_88';

export const generateAccessToken = (userId: string, role: string): string => {
  return jwt.sign({ id: userId, role }, JWT_SECRET, {
    expiresIn: '15m',
  });
};

export const generateRefreshToken = (userId: string, role: string): string => {
  return jwt.sign({ id: userId, role }, JWT_REFRESH_SECRET, {
    expiresIn: '7d',
  });
};
