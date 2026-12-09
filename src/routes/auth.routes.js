import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import * as auth from '../controllers/auth.controllers.js';

const r = Router();

// Аутентификация (регистрация и вход — публичные)
r.post('/register', auth.register);
r.post('/login', auth.login);
r.get('/me', requireAuth, auth.me);

export default r;
