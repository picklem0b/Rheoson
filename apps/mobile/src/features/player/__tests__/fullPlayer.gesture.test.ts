import {
  artworkTapSide,
  resolveArtworkTap,
} from '@/features/player/fullPlayer.gesture';

describe('fullPlayer.gesture', () => {
  it('splits the artwork into edge zones and a center zone', () => {
    expect(artworkTapSide(10, 300)).toBe('rewind');
    expect(artworkTapSide(50, 300)).toBe('rewind');
    expect(artworkTapSide(150, 300)).toBe('center');
    expect(artworkTapSide(250, 300)).toBe('forward');
    expect(artworkTapSide(10, 0)).toBe('center');
  });

  it('likes on a center double tap and resets after it fires', () => {
    const first = resolveArtworkTap(null, 'center', 1000);
    expect(first.action).toEqual({ action: 'none' });
    expect(first.next).toEqual({ side: 'center', atMs: 1000 });

    const second = resolveArtworkTap(first.next, 'center', 1200);
    expect(second.action).toEqual({ action: 'like' });
    expect(second.next).toBeNull();
  });

  it('seeks forward and back on edge double taps', () => {
    const first = resolveArtworkTap(null, 'forward', 1000);
    const second = resolveArtworkTap(first.next, 'forward', 1200);
    expect(second.action).toEqual({ action: 'seek', deltaMs: 5000 });

    const back = resolveArtworkTap(
      { side: 'rewind', atMs: 1000 },
      'rewind',
      1100,
    );
    expect(back.action).toEqual({ action: 'seek', deltaMs: -5000 });
  });

  it('ignores taps that switch sides or land after the window', () => {
    expect(
      resolveArtworkTap({ side: 'center', atMs: 1000 }, 'forward', 1100).action,
    ).toEqual({ action: 'none' });
    expect(
      resolveArtworkTap({ side: 'center', atMs: 1000 }, 'center', 5000).action,
    ).toEqual({ action: 'none' });
  });
});
