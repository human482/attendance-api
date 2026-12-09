import { badRequest } from './errorHandler.js';

export function parseId(value, name = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0)
    throw badRequest(`Параметр ${name} должен быть положительным целым числом`);
  return n;
}

/**
 * rules: { field: { type: 'string'|'int'|'date'|'email'|'enum', required, min, max, values } }
 * partial=true — для PATCH: поля необязательны, но если переданы — проверяются.
 * Возвращает новый объект только с известными полями (лишние отбрасываются).
 */
export function validateBody(body, rules, { partial = false } = {}) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Тело запроса должно быть JSON-объектом');
  }
  const errors = [];
  const out = {};
  for (const [field, rule] of Object.entries(rules)) {
    let v = body[field];
    if (v === undefined || v === null || v === '') {
      if (rule.required && !partial) errors.push(`${field}: обязательное поле`);
      if (v === null && rule.nullable) out[field] = null;
      continue;
    }
    switch (rule.type) {
      case 'string':
      case 'email': {
        if (typeof v !== 'string') {
          errors.push(`${field}: должно быть строкой`);
          break;
        }
        v = v.trim();
        if (rule.type === 'email') {
          v = v.toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
            errors.push(`${field}: некорректный email`);
            break;
          }
        }
        if (rule.min && v.length < rule.min) errors.push(`${field}: минимум ${rule.min} симв.`);
        else if (rule.max && v.length > rule.max)
          errors.push(`${field}: максимум ${rule.max} симв.`);
        else out[field] = v;
        break;
      }
      case 'int': {
        if (typeof v !== 'number' || !Number.isInteger(v)) {
          errors.push(`${field}: должно быть целым числом`);
          break;
        }
        if (rule.min !== undefined && v < rule.min) errors.push(`${field}: не меньше ${rule.min}`);
        else if (rule.max !== undefined && v > rule.max)
          errors.push(`${field}: не больше ${rule.max}`);
        else out[field] = v;
        break;
      }
      case 'date': {
        const d = new Date(v);
        if (typeof v !== 'string' || Number.isNaN(d.getTime()))
          errors.push(`${field}: некорректная дата (ISO 8601)`);
        else out[field] = d;
        break;
      }
      case 'enum': {
        if (!rule.values.includes(v)) errors.push(`${field}: допустимо ${rule.values.join(', ')}`);
        else out[field] = v;
        break;
      }
    }
  }
  if (errors.length) throw badRequest('Ошибка валидации', errors);
  if (partial && Object.keys(out).length === 0) throw badRequest('Нет полей для обновления');
  return out;
}
