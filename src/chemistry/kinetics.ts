import { PHYSICAL_CONSTANTS, requireFinite, requirePositive } from './thermodynamics';

export type ReactionOrder = 0 | 1 | 2;
export type KineticPoint = { time: number; concentration: number };

export function calculateArrheniusRateConstant(referenceRateConstant: number, activationEnergyKJPerMol: number, referenceTemperatureK: number, targetTemperatureK: number) {
  requirePositive(referenceRateConstant, 'Reference rate constant');
  requireFinite(activationEnergyKJPerMol, 'Activation energy');
  if (activationEnergyKJPerMol < 0) throw new RangeError('Activation energy cannot be negative.');
  requirePositive(referenceTemperatureK, 'Reference temperature');
  requirePositive(targetTemperatureK, 'Target temperature');
  const activationEnergyJPerMol = activationEnergyKJPerMol * 1000;
  const exponent = -activationEnergyJPerMol / PHYSICAL_CONSTANTS.gasConstant * (1 / targetTemperatureK - 1 / referenceTemperatureK);
  if (!Number.isFinite(exponent) || Math.abs(exponent) > 700) throw new RangeError('Arrhenius estimate exceeds the numerically representable range.');
  const targetRateConstant = referenceRateConstant * Math.exp(exponent);
  requirePositive(targetRateConstant, 'Target rate constant');
  return { targetRateConstant, exponent, activationEnergyJPerMol };
}

export function calculateIntegratedRateLaw(order: ReactionOrder, initialConcentration: number, rateConstant: number, time: number) {
  requirePositive(initialConcentration, 'Initial concentration');
  requireFinite(rateConstant, 'Rate constant');
  if (rateConstant < 0) throw new RangeError('Rate constant cannot be negative.');
  requireFinite(time, 'Elapsed time');
  if (time < 0) throw new RangeError('Elapsed time cannot be negative.');
  let concentration: number;
  let rate: number;
  let halfLife: number | null;
  let equation: string;
  let rateConstantUnit: string;
  if (order === 0) {
    concentration = initialConcentration - rateConstant * time;
    if (concentration < 0) throw new RangeError('The requested time exceeds the zero-order depletion time.');
    rate = rateConstant;
    halfLife = rateConstant === 0 ? null : initialConcentration / (2 * rateConstant);
    equation = '[A] = [A]₀ − kt';
    rateConstantUnit = 'mol L⁻¹ s⁻¹';
  } else if (order === 1) {
    concentration = initialConcentration * Math.exp(-rateConstant * time);
    rate = rateConstant * concentration;
    halfLife = rateConstant === 0 ? null : Math.LN2 / rateConstant;
    equation = 'ln([A]/[A]₀) = −kt';
    rateConstantUnit = 's⁻¹';
  } else if (order === 2) {
    concentration = 1 / (1 / initialConcentration + rateConstant * time);
    rate = rateConstant * concentration ** 2;
    halfLife = rateConstant === 0 ? null : 1 / (rateConstant * initialConcentration);
    equation = '1/[A] = 1/[A]₀ + kt';
    rateConstantUnit = 'L mol⁻¹ s⁻¹';
  } else {
    throw new RangeError('Reaction order must be 0, 1 or 2.');
  }
  requireFinite(concentration, 'Calculated concentration');
  requireFinite(rate, 'Calculated rate');
  return { order, concentration, rate, halfLife, equation, rateConstantUnit };
}

function linearRegression(x: number[], y: number[]) {
  const n = x.length;
  const meanX = x.reduce((sum, value) => sum + value, 0) / n;
  const meanY = y.reduce((sum, value) => sum + value, 0) / n;
  const sxx = x.reduce((sum, value) => sum + (value - meanX) ** 2, 0);
  if (!(sxx > 0)) throw new RangeError('Experimental time values must not all be identical.');
  const slope = x.reduce((sum, value, i) => sum + (value - meanX) * (y[i] - meanY), 0) / sxx;
  const intercept = meanY - slope * meanX;
  const sse = y.reduce((sum, value, i) => sum + (value - (intercept + slope * x[i])) ** 2, 0);
  const sst = y.reduce((sum, value) => sum + (value - meanY) ** 2, 0);
  const rSquared = sst === 0 ? 1 : 1 - sse / sst;
  const standardErrorSlope = n > 2 ? Math.sqrt((sse / (n - 2)) / sxx) : null;
  return { slope, intercept, rSquared, standardErrorSlope };
}

function modelConcentration(order: ReactionOrder, initial: number, k: number, time: number) {
  if (order === 0) return initial - k * time;
  if (order === 1) return initial * Math.exp(-k * time);
  return initial / (1 + k * initial * time);
}

function nonlinearFit(points: KineticPoint[], order: ReactionOrder) {
  const initial = points[0].concentration;
  const times = points.map(point => point.time - points[0].time);
  const maxTime = Math.max(...times);
  const minPositiveTime = Math.min(...times.filter(time => time > 0));
  const upper = order === 0 ? initial / maxTime : order === 1 ? 50 / minPositiveTime : 1e4 / (initial * minPositiveTime);
  const objective = (k: number) => points.reduce((sum, point, i) => {
    const predicted = modelConcentration(order, initial, k, times[i]);
    return sum + (point.concentration - predicted) ** 2;
  }, 0);
  let left = 0, right = upper;
  const ratio = (Math.sqrt(5) - 1) / 2;
  let x1 = right - ratio * (right - left), x2 = left + ratio * (right - left);
  let f1 = objective(x1), f2 = objective(x2);
  for (let i = 0; i < 180; i++) {
    if (f1 > f2) { left = x1; x1 = x2; f1 = f2; x2 = left + ratio * (right - left); f2 = objective(x2); }
    else { right = x2; x2 = x1; f2 = f1; x1 = right - ratio * (right - left); f1 = objective(x1); }
  }
  const candidates = [0, x1, x2, upper];
  const rateConstant = candidates.reduce((best, candidate) => objective(candidate) < objective(best) ? candidate : best, candidates[0]);
  const predictions = points.map((point, i) => modelConcentration(order, initial, rateConstant, times[i]));
  const residuals = points.map((point, i) => point.concentration - predictions[i]);
  const sse = residuals.reduce((sum, value) => sum + value ** 2, 0);
  const mean = points.reduce((sum, point) => sum + point.concentration, 0) / points.length;
  const sst = points.reduce((sum, point) => sum + (point.concentration - mean) ** 2, 0);
  const rSquared = sst === 0 ? 1 : 1 - sse / sst;
  const rmse = Math.sqrt(sse / points.length);
  const derivatives = times.map(time => order === 0 ? -time : order === 1 ? -time * initial * Math.exp(-rateConstant * time) : -time * initial ** 2 / (1 + rateConstant * initial * time) ** 2);
  const information = derivatives.reduce((sum, value) => sum + value ** 2, 0);
  const standardError = points.length > 1 && information > 0 ? Math.sqrt((sse / (points.length - 1)) / information) : null;
  return { rateConstant, predictions, residuals, sse, rmse, rSquared, standardError };
}

/** Fit zero-, first- and second-order integrated models with [A]0 fixed to the first observation. */
export function fitReactionOrder(input: KineticPoint[]) {
  if (input.length < 4) throw new RangeError('Enter at least four time–concentration observations.');
  const points = input.map((point, index) => {
    requireFinite(point.time, 'Time at row ' + (index + 1));
    requirePositive(point.concentration, 'Concentration at row ' + (index + 1));
    return { ...point };
  }).sort((a, b) => a.time - b.time);
  if (points.some((point, index) => index > 0 && point.time === points[index - 1].time)) throw new RangeError('Time values must be unique.');
  if (points[points.length - 1].time <= points[0].time) throw new RangeError('Experimental times must span a positive interval.');
  const x = points.map(point => point.time - points[0].time);
  const fits = ([0, 1, 2] as ReactionOrder[]).map(order => {
    const transformed = points.map(point => order === 0 ? point.concentration : order === 1 ? Math.log(point.concentration) : 1 / point.concentration);
    const linear = linearRegression(x, transformed);
    const linearRateConstant = order === 2 ? linear.slope : -linear.slope;
    const nonlinear = nonlinearFit(points, order);
    const unit = order === 0 ? 'mol L⁻¹ time⁻¹' : order === 1 ? 'time⁻¹' : 'L mol⁻¹ time⁻¹';
    return { order, linearized: { rateConstant: linearRateConstant, intercept: linear.intercept, rSquared: linear.rSquared, standardErrorSlope: linear.standardErrorSlope }, nonlinear: { ...nonlinear, unit }, transformedValues: transformed };
  });
  const ranked = [...fits].sort((a, b) => a.nonlinear.sse - b.nonlinear.sse);
  return {
    points,
    fits,
    bestOrder: ranked[0].order,
    bestFit: ranked[0],
    method: 'Nonlinear least squares minimizes concentration-space SSE with the initial concentration fixed to the first observation; golden-section search optimizes k. Linearized regressions are reported as diagnostics.',
    assumptions: ['Single reactant concentration follows one integrated rate law.', 'Temperature and volume are constant during the experiment.', 'The first measured concentration is treated as [A]₀.', 'Time units are inherited from the input and must be consistent across all observations.']
  };
}
