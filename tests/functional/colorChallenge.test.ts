/**
 * TC-WMA-001: Izklop alarma z barvnim izzivom
 * Specification: docs/testni-primeri.md
 */
import {
  COLOR_MATCH_PASS_THRESHOLD,
  colorMatchAccuracyPercent,
} from '@/scenes/alarmRinging/colorChallenge/colorAccuracy';
import type { HSV } from '@/scenes/alarmRinging/colorChallenge/hsvColor';

/** What the challenge does when the user taps "Check match". */
function checkMatch(memorized: HSV, guess: HSV) {
  const percent = colorMatchAccuracyPercent(memorized, guess);
  return { percent, passed: percent >= COLOR_MATCH_PASS_THRESHOLD };
}

describe('TC-WMA-001: Izklop alarma z barvnim izzivom', () => {
  const memorizedRed: HSV = { h: 0, s: 0.8, v: 0.9 };

  it('uses an 85 % pass threshold', () => {
    expect(COLOR_MATCH_PASS_THRESHOLD).toBe(85);
  });

  it('passes the challenge when the user reproduces the memorized color closely', () => {
    const result = checkMatch(memorizedRed, { h: 5, s: 0.78, v: 0.88 });

    expect(result.percent).toBeGreaterThanOrEqual(COLOR_MATCH_PASS_THRESHOLD);
    expect(result.passed).toBe(true);
  });

  it('passes with 100 % when the color is reproduced exactly', () => {
    expect(checkMatch(memorizedRed, memorizedRed)).toEqual({ percent: 100, passed: true });
  });

  it('does not dismiss the alarm when the user picks a clearly different color', () => {
    const result = checkMatch(memorizedRed, { h: 220, s: 0.3, v: 0.4 });

    expect(result.percent).toBeLessThan(COLOR_MATCH_PASS_THRESHOLD);
    expect(result.passed).toBe(false);
  });

  it('treats hue as circular (359° and 1° are almost the same red)', () => {
    const result = checkMatch({ h: 359, s: 0.8, v: 0.9 }, { h: 1, s: 0.8, v: 0.9 });

    expect(result.passed).toBe(true);
  });

  it('always reports a score between 0 and 100', () => {
    const opposite = checkMatch({ h: 0, s: 0, v: 0 }, { h: 180, s: 1, v: 1 });

    expect(opposite.percent).toBe(0);
    expect(opposite.passed).toBe(false);
  });
});
