import * as svc from '../services/groups.services.js';
import { parseId, validateBody } from '../middleware/validate.js';

const rules = {
  name: { type: 'string', required: true, min: 2, max: 30 },
  course: { type: 'int', required: true, min: 1, max: 4 },
};

export const list = async (_req, res) => res.json(await svc.list());
export const get = async (req, res) => res.json(await svc.getById(parseId(req.params.id)));
export const create = async (req, res) =>
  res.status(201).json(await svc.create(validateBody(req.body, rules)));
export const update = async (req, res) =>
  res.json(
    await svc.update(parseId(req.params.id), validateBody(req.body, rules, { partial: true })),
  );
export const remove = async (req, res) => {
  await svc.remove(parseId(req.params.id));
  res.status(204).end();
};
