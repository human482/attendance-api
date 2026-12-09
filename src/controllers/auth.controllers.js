import * as auth from '../services/auth.services.js';
import { validateBody } from '../middleware/validate.js';

export const register = async (req, res) => {
  const data = validateBody(req.body, {
    email: { type: 'email', required: true, max: 120 },
    name: { type: 'string', required: true, min: 2, max: 80 },
    password: { type: 'string', required: true, min: 8, max: 72 },
  });
  res.status(201).json(await auth.register(data));
};

export const login = async (req, res) => {
  const data = validateBody(req.body, {
    email: { type: 'email', required: true },
    password: { type: 'string', required: true },
  });
  res.status(200).json(await auth.login(data));
};

export const me = (req, res) => res.json(req.user);
export const users = async (_req, res) => res.json(await auth.listUsers());
