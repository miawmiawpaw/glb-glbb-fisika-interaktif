import { describe, it, expect } from 'vitest';
import { gradeAnswer, scoreAttempt } from '../src/quiz/grade.js';

const num = (key, tol = 1) => ({ type: 'numeric', answer_key: key, tolerance_pct: tol });

describe('gradeAnswer numeric', () => {
  it('kunci 20, toleransi 1%', () => {
    expect(gradeAnswer(num('20'), '20,19')).toBe(true);
    expect(gradeAnswer(num('20'), '20,21')).toBe(false);
    expect(gradeAnswer(num('20'), '20.1')).toBe(true);
  });
  it('kunci desimal bertitik', () => expect(gradeAnswer(num('19.6'), '19,6')).toBe(true));
  it('kunci 0 hanya |x| <= 1e-9', () => {
    expect(gradeAnswer(num('0'), '0')).toBe(true);
    expect(gradeAnswer(num('0'), '1e-10')).toBe(false); // parseDecimal menolak notasi ilmiah
    expect(gradeAnswer(num('0'), '0,001')).toBe(false);
  });
  it('kosong / bukan angka salah', () => {
    expect(gradeAnswer(num('20'), '')).toBe(false);
    expect(gradeAnswer(num('20'), null)).toBe(false);
    expect(gradeAnswer(num('20'), 'abc')).toBe(false);
  });
});

describe('gradeAnswer mc & scoreAttempt', () => {
  it('mc membandingkan id opsi', () => {
    const q = { type: 'mc', answer_key: 'b' };
    expect(gradeAnswer(q, 'b')).toBe(true);
    expect(gradeAnswer(q, 'a')).toBe(false);
    expect(gradeAnswer(q, null)).toBe(false);
  });
  it('3 dari 4 -> 75; kosong -> 0', () => {
    expect(scoreAttempt([true, true, true, false])).toBe(75);
    expect(scoreAttempt([])).toBe(0);
  });
});
