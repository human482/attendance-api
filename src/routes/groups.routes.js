import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import * as groups from '../controllers/groups.controllers.js';

const r = Router();
const admin = requireRole('admin');

// Группы (изменяет только admin)
r.get('/', requireAuth, groups.list);
r.get('/:id', requireAuth, groups.get);
r.post('/', requireAuth, admin, groups.create);
r.patch('/:id', requireAuth, admin, groups.update);
r.delete('/:id', requireAuth, admin, groups.remove);

export default r;
