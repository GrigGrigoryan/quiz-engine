import { deadlineOf, hasAttemptsLeft, isOverdue, scoreOf } from './attempt-rules';

describe('attempt rules', () => {
  const start = new Date('2026-01-01T10:00:00Z');

  it('has no deadline without a time limit', () => {
    expect(deadlineOf(start, null)).toBeNull();
    expect(isOverdue(start, null, new Date('2030-01-01'))).toBe(false);
  });

  it('is overdue only after the deadline, not on it', () => {
    expect(deadlineOf(start, 10)).toEqual(new Date('2026-01-01T10:10:00Z'));
    expect(isOverdue(start, 10, new Date('2026-01-01T10:10:00Z'))).toBe(false);
    expect(isOverdue(start, 10, new Date('2026-01-01T10:10:00.001Z'))).toBe(true);
  });

  it('scores against every question in the quiz', () => {
    expect(scoreOf(1, 4)).toBe(25);
    expect(scoreOf(0, 0)).toBe(0);
  });

  it.each([
    [0, 1, true],
    [1, 1, false],
    [100, null, true],
  ])('with %i used and a limit of %s allows another: %s', (used, max, expected) => {
    expect(hasAttemptsLeft(used, max)).toBe(expected);
  });
});
