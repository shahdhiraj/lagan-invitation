/** "06 दिसम्बर 2026" as pieces: every digit on its own (so each can roll separately), the words between kept whole. */
export type DateToken = { text: string; digit: boolean };

export function dateTokens(date: string): DateToken[] {
  return date
    .split(/(\d)/)
    .filter((s) => s !== "")
    .map((s) => ({ text: s, digit: /^\d$/.test(s) }));
}

/** what each token shows `elapsed` ms into the roll: a digit spins until its turn comes (left to right), then locks */
export function rollFrame(tokens: DateToken[], elapsed: number, rand: () => number = Math.random): { shown: string[]; done: boolean } {
  let d = 0;
  let done = true;
  const shown = tokens.map((t) => {
    if (!t.digit) return t.text;
    const lockAt = 520 + d++ * 130;
    if (elapsed >= lockAt) return t.text;
    done = false;
    return String(Math.floor(rand() * 10));
  });
  return { shown, done };
}
