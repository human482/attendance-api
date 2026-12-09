import * as svc from '../services/reports.services.js';
import { parseId } from '../middleware/validate.js';

export const groupSummary = async (req, res) =>
  res.json(await svc.groupSummary(parseId(req.params.groupId, 'groupId')));
