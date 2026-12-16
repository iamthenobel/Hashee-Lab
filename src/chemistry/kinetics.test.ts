import { describe, expect, it } from 'vitest';
import { calculateArrheniusRateConstant, calculateIntegratedRateLaw, fitReactionOrder } from './kinetics';

describe('chemical kinetics', () => {
  it('calculates Arrhenius temperature dependence with the correct trend', () => {
    const hotter = calculateArrheniusRateConstant(0.01, 50, 298.15, 350);
    const colder = calculateArrheniusRateConstant(0.01, 50, 298.15, 250);
    expect(hotter.targetRateConstant).toBeGreaterThan(0.01);
    expect(colder.targetRateConstant).toBeLessThan(0.01);
    expect(calculateArrheniusRateConstant(0.01, 0, 298.15, 350).targetRateConstant).toBeCloseTo(0.01);
    expect(() => calculateArrheniusRateConstant(0.01, -2, 298.15, 350)).toThrow();
    expect(() => calculateArrheniusRateConstant(0.01, 50, 0, 350)).toThrow();
  });

  it('evaluates zero-, first- and second-order integrated rate laws', () => {
    const zero = calculateIntegratedRateLaw(0, 1, 0.1, 2);
    const first = calculateIntegratedRateLaw(1, 1, 0.1, 2);
    const second = calculateIntegratedRateLaw(2, 1, 0.1, 2);
    expect(zero.concentration).toBeCloseTo(0.8);
    expect(first.concentration).toBeCloseTo(Math.exp(-0.2));
    expect(second.concentration).toBeCloseTo(1 / 1.2);
    expect(zero.halfLife).toBeCloseTo(5);
    expect(first.halfLife).toBeCloseTo(Math.LN2 / 0.1);
    expect(second.halfLife).toBeCloseTo(10);
    expect(() => calculateIntegratedRateLaw(0, 1, 1, 2)).toThrow();
    expect(() => calculateIntegratedRateLaw(1, 1, -1, 2)).toThrow();
  });

  it('identifies zero-order kinetics from synthetic observations', () => {
    const points = [0, 1, 2, 3, 4].map(time => ({ time, concentration: 1 - 0.1 * time }));
    const result = fitReactionOrder(points);
    expect(result.bestOrder).toBe(0);
    expect(result.bestFit.nonlinear.rateConstant).toBeCloseTo(0.1, 5);
    expect(result.bestFit.nonlinear.rmse).toBeLessThan(1e-6);
  });

  it('identifies first-order kinetics and estimates the rate constant', () => {
    const points = [0, 1, 2, 3, 4, 5].map(time => ({ time, concentration: 0.8 * Math.exp(-0.25 * time) }));
    const result = fitReactionOrder(points);
    expect(result.bestOrder).toBe(1);
    expect(result.bestFit.nonlinear.rateConstant).toBeCloseTo(0.25, 5);
    expect(result.bestFit.nonlinear.rSquared).toBeCloseTo(1, 7);
  });

  it('identifies second-order kinetics and estimates the rate constant', () => {
    const points = [0, 1, 2, 3, 4, 5].map(time => ({ time, concentration: 1 / (1 + 0.3 * time) }));
    const result = fitReactionOrder(points);
    expect(result.bestOrder).toBe(2);
    expect(result.bestFit.nonlinear.rateConstant).toBeCloseTo(0.3, 5);
  });

  it('rejects insufficient, duplicate-time and non-positive concentration data', () => {
    expect(() => fitReactionOrder([{ time: 0, concentration: 1 }, { time: 1, concentration: 0.8 }, { time: 2, concentration: 0.6 }])).toThrow();
    expect(() => fitReactionOrder([{ time: 0, concentration: 1 }, { time: 1, concentration: 0.8 }, { time: 1, concentration: 0.7 }, { time: 2, concentration: 0.6 }])).toThrow();
    expect(() => fitReactionOrder([{ time: 0, concentration: 1 }, { time: 1, concentration: 0.8 }, { time: 2, concentration: 0 }, { time: 3, concentration: 0.4 }])).toThrow();
  });
});
