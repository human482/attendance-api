import * as svc from '../services/students.services.js';
import { parseId, validateBody } from '../middleware/validate.js';

const rules = {
  fullName: { type: 'string', required: true, min: 3, max: 120 },
  studentCode: { type: 'string', required: true, min: 3, max: 20 },
  groupId: { type: 'int', required: true, min: 1 },
};

export const list = async (req, res) =>
  res.json(
    await svc.list({
      groupId: req.query.groupId ? parseId(req.query.groupId, 'groupId') : undefined,
    }),
  );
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
