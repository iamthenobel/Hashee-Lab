export type TemperatureUnit = 'K' | '°C';
export type EnergyUnit = 'J' | 'kJ';

export const PHYSICAL_CONSTANTS = Object.freeze({
  gasConstant: 8.31446261815324, // J mol−1 K−1
  faradayConstant: 96485.33212, // C mol−1
  avogadroConstant: 6.02214076e23, // mol−1, exact SI value
  standardPressure: 100_000 // Pa, IUPAC standard pressure
});

export function requireFinite(value: number, label = 'Value'): number {
  if (!Number.isFinite(value)) throw new RangeError(`${label} must be a finite number.`);
  return value;
}

export function requirePositive(value: number, label = 'Value'): number {
  requireFinite(value, label);
  if (value <= 0) throw new RangeError(`${label} must be greater than zero.`);
  return value;
}

export function toKelvin(value: number, unit: TemperatureUnit): number {
  requireFinite(value, 'Temperature');
  const kelvin = unit === '°C' ? value + 273.15 : value;
  if (kelvin < 0) throw new RangeError('Temperature cannot be below absolute zero.');
  return kelvin;
}

export function fromKelvin(value: number, unit: TemperatureUnit): number {
  requireFinite(value, 'Temperature');
  if (value < 0) throw new RangeError('Temperature cannot be below absolute zero.');
  return unit === '°C' ? value - 273.15 : value;
}

export function convertEnergy(value: number, from: EnergyUnit, to: EnergyUnit): number {
  requireFinite(value, 'Energy');
  if (from === to) return value;
  return from === 'J' ? value / 1000 : value * 1000;
}

/** Display-only rounding. Keep the unrounded calculation result separately. */
export function formatSignificant(value: number, significantFigures = 4): string {
  requireFinite(value, 'Result');
  if (!Number.isInteger(significantFigures) || significantFigures < 1 || significantFigures > 12) {
    throw new RangeError('Significant figures must be an integer from 1 to 12.');
  }
  const magnitude = Math.abs(value);
  if (magnitude >= 1_000 || (magnitude > 0 && magnitude < 0.001)) {
    return value.toExponential(significantFigures - 1);
  }
  return value.toPrecision(significantFigures);
}
