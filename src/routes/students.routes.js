import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import * as students from '../controllers/students.controllers.js';

const r = Router();
const admin = requireRole('admin');

// Студенты (изменяет только admin)
r.get('/', requireAuth, students.list);
r.get('/:id', requireAuth, students.get);
r.post('/', requireAuth, admin, students.create);
r.patch('/:id', requireAuth, admin, students.update);
r.delete('/:id', requireAuth, admin, students.remove);

export default r;
