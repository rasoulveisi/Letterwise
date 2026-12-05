import { readProgress, readProgressRequest } from './progress-contracts';

describe('progress contracts', () => {
  it('accepts v2 progress without rewriting legacy letter data', () => {
    const progress = { version: 2, letters: { anything: { arbitrary: true } } };

    expect(readProgressRequest({ progress })).toEqual(progress);
  });

  it('rejects non-v2 or null letters payloads', () => {
    expect(readProgressRequest({ progress: { version: 1, letters: {} } })).toBeNull();
    expect(readProgressRequest({ progress: { version: 2, letters: null } })).toBeNull();
  });

  it('treats missing remote progress as no snapshot', () => {
    expect(readProgress(null)).toBeNull();
  });
});
