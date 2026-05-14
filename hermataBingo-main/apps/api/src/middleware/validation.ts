import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodIssue, ZodError } from 'zod';

function formatErrors(errors: ZodIssue[]): { path: string; message: string }[] {
  return errors.map(e => ({
    path: e.path.join('.'),
    message: e.message
  }));
}

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: formatErrors(error.issues)
        });
      }
      next(error);
    }
  };
}

export function validateParams(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.params);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ 
          error: 'Invalid parameters', 
          details: formatErrors(error.issues)
        });
      }
      next(error);
    }
  };
}