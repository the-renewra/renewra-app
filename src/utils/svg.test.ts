import { ensurePath, ensurePathSequence } from './svg';

describe('ensurePath', () => {
  it('returns fallback for undefined input', () => {
    expect(ensurePath(undefined)).toBe('M0 0');
  });

  it('returns fallback for invalid command', () => {
    expect(ensurePath('XYZ 10 10')).toBe('M0 0');
  });

  it('preserves valid path', () => {
    const path = 'M10 10 L20 20';
    expect(ensurePath(path)).toBe(path);
  });

  it('logs for invalid type', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    ensurePath(123 as any);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('ensurePathSequence', () => {
  it('returns fallback when sequence invalid', () => {
    expect(ensurePathSequence(undefined)).toEqual(['M0 0']);
  });

  it('normalizes each entry with ensurePath', () => {
    expect(ensurePathSequence(['M0 0', 'invalid'])).toEqual(['M0 0', 'M0 0']);
  });
});
