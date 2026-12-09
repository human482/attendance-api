import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import * as reports from '../controllers/reports.controllers.js';

const r = Router();

// Отчёты
r.get('/groups/:groupId/attendance', requireAuth, reports.groupSummary);

export default r;
