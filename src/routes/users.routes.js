import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import * as auth from '../controllers/auth.controllers.js';

const r = Router();

// Пользователи (только admin)
r.get('/', requireAuth, requireRole('admin'), auth.users);

export default r;
