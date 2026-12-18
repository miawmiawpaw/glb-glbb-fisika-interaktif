import { parseDecimal } from '../../../shared/physics/src/index.js';

export function gradeAnswer(question, answer) {
  if (answer == null) return false;
  if (question.type === 'mc') return String(answer) === String(question.answer_key);
  const a = parseDecimal(answer);
  const k = parseDecimal(question.answer_key);
  if (!Number.isFinite(a) || !Number.isFinite(k)) return false;
  if (k === 0) return Math.abs(a) <= 1e-9;
  return Math.abs(a - k) <= (Math.abs(k) * Number(question.tolerance_pct ?? 1)) / 100;
}

// answers: array of boolean atau {isCorrect}
export function scoreAttempt(answers) {
  if (!answers.length) return 0;
  const ok = answers.filter((a) => (typeof a === 'boolean' ? a : a?.isCorrect ?? a?.is_correct)).length;
  return Math.round((100 * ok) / answers.length);
}
