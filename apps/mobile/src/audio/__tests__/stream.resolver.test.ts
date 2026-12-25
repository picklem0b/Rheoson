import {
  CONFIRMED_UNAVAILABLE_REASONS,
  ConfirmedUnplayableMediaError,
  isConfirmedUnavailableReason,
  StreamResolutionError,
  UnavailableStreamResolver,
} from '../stream.resolver';

describe('stream resolver contract', () => {
  it('keeps the placeholder resolver behind the StreamResolver interface', async () => {
    const resolver = new UnavailableStreamResolver();
    await expect(resolver.resolve('  ')).rejects.toBeInstanceOf(StreamResolutionError);
    await expect(resolver.resolve('dQw4w9WgXcQ')).rejects.toThrow(/Phase 4/);
    expect(resolver.peekCached()).toBeNull();
    expect(() => resolver.invalidate()).not.toThrow();
  });

  it('marks confirmed unplayable errors as stream resolution errors', () => {
    const error = new ConfirmedUnplayableMediaError('Video has been removed');
    expect(error).toBeInstanceOf(StreamResolutionError);
    expect(error.name).toBe('ConfirmedUnplayableMediaError');
    expect(error.message).toBe('Video has been removed');
  });

  it('recognises confirmed unavailable reasons regardless of case', () => {
    expect(CONFIRMED_UNAVAILABLE_REASONS.length).toBeGreaterThan(0);
    expect(isConfirmedUnavailableReason('This VIDEO HAS BEEN REMOVED by uploader')).toBe(true);
    expect(isConfirmedUnavailableReason('Blocked in your country')).toBe(true);
    expect(isConfirmedUnavailableReason('Temporary network error')).toBe(false);
  });
});
