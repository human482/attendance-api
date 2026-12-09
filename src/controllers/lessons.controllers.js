import * as svc from '../services/lessons.services.js';
import { parseId, validateBody } from '../middleware/validate.js';
import { badRequest } from '../middleware/errorHandler.js';

const rules = {
  subject: { type: 'string', required: true, min: 2, max: 120 },
  date: { type: 'date', required: true },
  groupId: { type: 'int', required: true, min: 1 },
};

function dateQuery(v, name) {
  if (!v) return undefined;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw badRequest(`Параметр ${name} должен быть датой ISO 8601`);
  return d;
}

export const list = async (req, res) =>
  res.json(
    await svc.list({
      groupId: req.query.groupId ? parseId(req.query.groupId, 'groupId') : undefined,
      from: dateQuery(req.query.from, 'from'),
      to: dateQuery(req.query.to, 'to'),
    }),
  );
export const get = async (req, res) => res.json(await svc.getById(parseId(req.params.id)));
export const create = async (req, res) =>
  res.status(201).json(await svc.create(validateBody(req.body, rules), req.user));
export const update = async (req, res) =>
  res.json(
    await svc.update(
      parseId(req.params.id),
      validateBody(req.body, rules, { partial: true }),
      req.user,
    ),
  );
export const remove = async (req, res) => {
  await svc.remove(parseId(req.params.id), req.user);
  res.status(204).end();
};
