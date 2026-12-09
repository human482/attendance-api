import { Router } from 'express';
import authRoutes from './auth.routes.js';
import usersRoutes from './users.routes.js';
import groupsRoutes from './groups.routes.js';
import studentsRoutes from './students.routes.js';
import lessonsRoutes from './lessons.routes.js';
import attendanceRoutes from './attendance.routes.js';
import reportsRoutes from './reports.routes.js';

const r = Router();

r.get('/health', (_req, res) => res.json({ status: 'ok' }));

r.use('/auth', authRoutes);
r.use('/users', usersRoutes);
r.use('/groups', groupsRoutes);
r.use('/students', studentsRoutes);
r.use('/lessons', lessonsRoutes);
r.use('/attendance', attendanceRoutes);
r.use('/reports', reportsRoutes);

export default r;
