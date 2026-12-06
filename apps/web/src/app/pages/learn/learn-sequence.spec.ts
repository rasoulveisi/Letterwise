import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildLearnSteps } from './learn-sequence';
import { allLetters } from '../../learning/script-helpers';
import { HY_SCRIPT } from '../../learning/scripts/hy.script';

describe('learn-sequence', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps the same questions when the choices are shuffled again', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    const first = buildLearnSteps(HY_SCRIPT).filter((step) => step.kind === 'match-letter');

    random.mockReturnValue(0.99);
    const second = buildLearnSteps(HY_SCRIPT).filter((step) => step.kind === 'match-letter');

    expect(second.map((step) => step.targetLetter)).toEqual(first.map((step) => step.targetLetter));
    expect(second[0].options).not.toEqual(first[0].options);
  });

  it('starts with alphabet overview then pair-intro for each pair', () => {
    const steps = buildLearnSteps(HY_SCRIPT);
    expect(steps[0]?.kind).toBe('alphabet-overview');
    const intros = steps.filter((s) => s.kind === 'pair-intro');
    expect(intros.length).toBe(HY_SCRIPT.confusablePairs.length);
    for (let i = 0; i < HY_SCRIPT.confusablePairs.length; i++) {
      expect(intros[i]?.pairId).toBe(HY_SCRIPT.confusablePairs[i]?.id);
    }
  });

  it('ends with match-letter steps that have four unique options', () => {
    const steps = buildLearnSteps(HY_SCRIPT);
    const matches = steps.filter((s) => s.kind === 'match-letter');
    expect(matches.length).toBe(allLetters(HY_SCRIPT).length);
    for (const m of matches) {
      expect(m.options.length).toBe(4);
      expect(new Set(m.options).size).toBe(4);
      expect(m.options.includes(m.targetLetter)).toBe(true);
    }
  });
});
