import * as svc from '../services/attendance.services.js';
import { parseId, validateBody } from '../middleware/validate.js';
import { badRequest } from '../middleware/errorHandler.js';

const STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];
const rules = {
  lessonId: { type: 'int', required: true, min: 1 },
  studentId: { type: 'int', required: true, min: 1 },
  status: { type: 'enum', required: true, values: STATUSES },
  comment: { type: 'string', max: 255 },
};
const { lessonId: _l, studentId: _s, ...patchRules } = rules;

export const list = async (req, res) => {
  const { lessonId, studentId, status } = req.query;
  if (status && !STATUSES.includes(status))
    throw badRequest(`status: допустимо ${STATUSES.join(', ')}`);
  res.json(
    await svc.list({
      lessonId: lessonId ? parseId(lessonId, 'lessonId') : undefined,
      studentId: studentId ? parseId(studentId, 'studentId') : undefined,
      status: status || undefined,
    }),
  );
};
export const get = async (req, res) => res.json(await svc.getById(parseId(req.params.id)));
export const create = async (req, res) =>
  res.status(201).json(await svc.create(validateBody(req.body, rules), req.user));
export const update = async (req, res) =>
  res.json(
    await svc.update(
      parseId(req.params.id),
      validateBody(req.body, patchRules, { partial: true }),
      req.user,
    ),
  );
export const remove = async (req, res) => {
  await svc.remove(parseId(req.params.id), req.user);
  res.status(204).end();
};
