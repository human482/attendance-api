import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import * as attendance from '../controllers/attendance.controllers.js';

const r = Router();

// Посещаемость (изменяет владелец занятия или admin)
r.get('/', requireAuth, attendance.list);
r.get('/:id', requireAuth, attendance.get);
r.post('/', requireAuth, attendance.create);
r.patch('/:id', requireAuth, attendance.update);
r.delete('/:id', requireAuth, attendance.remove);

export default r;
