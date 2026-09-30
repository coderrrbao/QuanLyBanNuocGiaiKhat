import { authenticate, authorize } from './auth.middleware.js';

export const requireAdmin = (req, res, next) =>
    authenticate(req, res, () => authorize(['ADMIN'])(req, res, next));