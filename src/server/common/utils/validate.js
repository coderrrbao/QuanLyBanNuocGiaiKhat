import { ZodError } from 'zod';
import { AppError } from '../error/AppError.js';

export const validate = (schema, data) => {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      const formattedErrors = error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      const combinedMessage = formattedErrors.map(e => e.message).join('; ');

      throw new AppError(combinedMessage, 400, 'validationError', formattedErrors);
    }
    throw error;
  }
};