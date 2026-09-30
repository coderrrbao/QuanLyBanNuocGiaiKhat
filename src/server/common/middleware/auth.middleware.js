import jwt from 'jsonwebtoken';
import env from '../../config/environment.js';

export const authenticate = (req, res, next) => {
    const [scheme, token] = (req.get('authorization') || '').split(' ', 2);
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
        return res.status(401).json({ status: 'error', message: 'Cần đăng nhập để tiếp tục.' });
    }

    if (!env.jwtSecret) {
        return res.status(503).json({ status: 'error', message: 'Chưa cấu hình JWT_SECRET.' });
    }

    try {
        req.user = jwt.verify(token, env.jwtSecret);
        return next();
    } catch {
        return res.status(401).json({ status: 'error', message: 'Token không hợp lệ hoặc đã hết hạn.' });
    }
};

export const authorize = (allowedRoles) => (req, res, next) => {
    const roleCode = req.user?.roleCode ?? req.user?.role?.code ?? req.user?.role;
    if (!roleCode) {
        return res.status(401).json({ status: 'error', message: 'Cần đăng nhập để tiếp tục.' });
    }

    const normalizedRole = String(roleCode).toUpperCase();
    if (!allowedRoles.some((role) => role.toUpperCase() === normalizedRole)) {
        return res.status(403).json({ status: 'error', message: 'Bạn không có quyền thực hiện thao tác này.' });
    }

    return next();
};