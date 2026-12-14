/**
 * TC-WMA-002: Izklop alarma z glasovnim izzivom
 * Specification: docs/testni-primeri.md
 */
import { transcriptMatchesPhrase } from '@/scenes/alarmRinging/voiceChallenge/matchTranscript';
import { getVoicePhraseSuggestions } from '@/scenes/alarmRinging/voiceChallenge/phrases';

/** The voice challenge requires two successful rounds in a row. */
function runVoiceChallenge(phrase: string, round1: string, round2: string): boolean {
  return transcriptMatchesPhrase(round1, phrase) && transcriptMatchesPhrase(round2, phrase);
}

describe('TC-WMA-002: Izklop alarma z glasovnim izzivom', () => {
  const phrase = 'Rise and shine today';

  it.each([
    ['exact transcript', 'rise and shine today'],
    ['different casing and punctuation', 'RISE, and SHINE today!'],
    ['extra words before and after', 'okay rise and shine today please'],
  ])('accepts the spoken phrase: %s', (_label, transcript) => {
    expect(transcriptMatchesPhrase(transcript, phrase)).toBe(true);
  });

  it('dismisses the alarm after two matching rounds', () => {
    expect(runVoiceChallenge(phrase, 'rise and shine today', 'Rise and shine, today.')).toBe(true);
  });

  it('rejects an unrelated phrase, so the alarm keeps ringing', () => {
    expect(transcriptMatchesPhrase('good morning world', phrase)).toBe(false);
    expect(runVoiceChallenge(phrase, 'rise and shine today', 'good morning world')).toBe(false);
  });

  it('rejects an empty transcript (user said nothing)', () => {
    expect(transcriptMatchesPhrase('', phrase)).toBe(false);
  });

  it('every suggested wake-up phrase can be matched when spoken', () => {
    const suggestions = getVoicePhraseSuggestions();

    expect(suggestions.length).toBeGreaterThan(0);
    for (const suggestion of suggestions) {
      expect(transcriptMatchesPhrase(suggestion.toUpperCase(), suggestion)).toBe(true);
    }
  });
});
