import { Request, Response, NextFunction } from 'express';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction): any => {
  console.error('Unhandled System Error:', err);

  const success = false;
  let statusCode = err.status || err.statusCode || 500;
  let message = err.message || 'An internal server exception transpired.';
  let errors: any[] = [];

  // Catch duplicate key errors (11000)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${field} already exists. Please supply another.`;
  }

  // Catch validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation rules infraction detected.';
    errors = Object.values(err.errors || {}).map((e: any) => ({
      field: e.path,
      message: e.message
    }));
  }

  // Catch cast errors (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid format for field reference [${err.path}]: '${err.value}'`;
  }

  // Catch JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Access verification failed. Secret token signature is compromised.';
  }

  return res.status(statusCode).json({
    success,
    message,
    errors: errors.length > 0 ? errors : undefined
  });
};
