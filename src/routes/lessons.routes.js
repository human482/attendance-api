import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import * as lessons from '../controllers/lessons.controllers.js';

const r = Router();

// Занятия (изменяет владелец или admin)
r.get('/', requireAuth, lessons.list);
r.get('/:id', requireAuth, lessons.get);
r.post('/', requireAuth, lessons.create);
r.patch('/:id', requireAuth, lessons.update);
r.delete('/:id', requireAuth, lessons.remove);

export default r;
