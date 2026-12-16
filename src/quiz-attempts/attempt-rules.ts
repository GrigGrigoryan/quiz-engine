/** Pure rules for quiz attempts: no I/O, so they are cheap to test exhaustively. */

export function deadlineOf(startedAt: Date, timeLimitMinutes: number | null): Date | null {
  return timeLimitMinutes === null
    ? null
    : new Date(startedAt.getTime() + timeLimitMinutes * 60_000);
}

export function isOverdue(
  startedAt: Date,
  timeLimitMinutes: number | null,
  now: Date = new Date(),
): boolean {
  const deadline = deadlineOf(startedAt, timeLimitMinutes);
  return deadline !== null && now > deadline;
}

/** Percentage of all questions in the quiz, not only of the answered ones. */
export function scoreOf(correctAnswers: number, totalQuestions: number): number {
  return totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
}

/** `maxAttempts` of null means unlimited. Expired attempts are used attempts. */
export function hasAttemptsLeft(usedAttempts: number, maxAttempts: number | null): boolean {
  return maxAttempts === null || usedAttempts < maxAttempts;
}
