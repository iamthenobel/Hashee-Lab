import { describe, expect, it } from 'vitest';
import {
  convertEnergy, formatSignificant, fromKelvin, PHYSICAL_CONSTANTS,
  requirePositive, toKelvin
} from './thermodynamics';

describe('thermodynamics shared scientific primitives', () => {
  it('uses documented SI constants', () => {
    expect(PHYSICAL_CONSTANTS.gasConstant).toBeCloseTo(8.314462618, 9);
    expect(PHYSICAL_CONSTANTS.avogadroConstant).toBe(6.02214076e23);
    expect(PHYSICAL_CONSTANTS.standardPressure).toBe(100000);
  });

  it('converts absolute and Celsius temperatures without accepting below-zero kelvin', () => {
    expect(toKelvin(25, '°C')).toBeCloseTo(298.15, 10);
    expect(fromKelvin(298.15, '°C')).toBeCloseTo(25, 10);
    expect(toKelvin(0, 'K')).toBe(0);
    expect(() => toKelvin(-273.16, '°C')).toThrow(/absolute zero/i);
    expect(() => fromKelvin(-0.01, 'K')).toThrow(/absolute zero/i);
  });

  it('converts joules and kilojoules', () => {
    expect(convertEnergy(1250, 'J', 'kJ')).toBe(1.25);
    expect(convertEnergy(2.5, 'kJ', 'J')).toBe(2500);
    expect(convertEnergy(7, 'J', 'J')).toBe(7);
  });

  it('validates finite and positive quantities', () => {
    expect(requirePositive(2.5)).toBe(2.5);
    expect(() => requirePositive(0)).toThrow(/greater than zero/i);
    expect(() => requirePositive(Number.NaN)).toThrow(/finite/i);
  });

  it('formats significant figures for display only', () => {
    expect(formatSignificant(1234.567, 4)).toBe('1.235e+3');
    expect(() => formatSignificant(1, 0)).toThrow(/1 to 12/i);
  });
});
