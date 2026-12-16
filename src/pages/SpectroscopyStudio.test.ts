import { describe, expect, it } from 'vitest';
import { detectPeaks, integrateNMRRegion, parseSpectrum, processSpectrum } from './SpectroscopyStudio';

describe('Spectroscopy Studio data handling', () => {
  it('parses numeric X/Y pairs, ignores headers and sorts by X', () => {
    expect(parseSpectrum('X,Y\n3,30\n1,10\n2,20\ninvalid,row')).toEqual([
      { x: 1, y: 10 }, { x: 2, y: 20 }, { x: 3, y: 30 }
    ]);
  });

  it('does not mutate source points during signal processing', () => {
    const source = [{ x: 0, y: 2 }, { x: 1, y: 4 }, { x: 2, y: 6 }];
    const result = processSpectrum(source, 'none', 1, 'max');
    expect(source.map(point => point.y)).toEqual([2, 4, 6]);
    expect(result.map(point => point.y)).toEqual([1 / 3, 2 / 3, 1]);
  });

  it('normalizes a constant signal without producing non-finite values', () => {
    const result = processSpectrum([{ x: 0, y: 5 }, { x: 1, y: 5 }], 'none', 1, 'minmax');
    expect(result.map(point => point.y)).toEqual([5, 5]);
    expect(result.every(point => Number.isFinite(point.y))).toBe(true);
  });

  it('detects local maxima above the configured relative threshold', () => {
    const points = [0, 1, 5, 1, 0].map((y, x) => ({ x, y }));
    expect(detectPeaks(points, 'maximum', 8)).toMatchObject([{ x: 2, y: 5, kind: 'maximum' }]);
  });

  it('integrates a baseline-offset region using trapezoids', () => {
    const points = [{ x: 0, y: 2 }, { x: 1, y: 4 }, { x: 2, y: 2 }];
    expect(integrateNMRRegion(points, 0, 2)).toBe(2);
  });

  it('returns null when an integration window contains fewer than two samples', () => {
    expect(integrateNMRRegion([{ x: 0, y: 1 }, { x: 1, y: 2 }], 0.2, 0.8)).toBeNull();
  });
});
