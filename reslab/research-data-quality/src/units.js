'use strict';

const UNITS = Object.freeze({
  '1': { dimension: 'dimensionless', symbol: '1' },
  '%': { dimension: 'dimensionless', symbol: '%' },
  'pH': { dimension: 'dimensionless', symbol: 'pH' },
  'mm': { dimension: 'length', symbol: 'mm' },
  'cm': { dimension: 'length', symbol: 'cm' },
  'm': { dimension: 'length', symbol: 'm' },
  'km': { dimension: 'length', symbol: 'km' },
  'mg': { dimension: 'mass', symbol: 'mg' },
  'g': { dimension: 'mass', symbol: 'g' },
  'kg': { dimension: 'mass', symbol: 'kg' },
  'mg/kg': { dimension: 'mass_fraction', symbol: 'mg/kg' },
  'g/kg': { dimension: 'mass_fraction', symbol: 'g/kg' },
  'degrees_C': { dimension: 'temperature', symbol: '°C' },
  'mS/cm': { dimension: 'conductivity', symbol: 'mS/cm' },
  'dS/m': { dimension: 'conductivity', symbol: 'dS/m' }
});

function getUnit(symbol) {
  return UNITS[symbol] || null;
}

function validateUnit(symbol, expectedDimension = null) {
  const unit = getUnit(symbol);

  if (!unit) return { valid: false, reason: 'UNKNOWN_UNIT' };

  if (expectedDimension && unit.dimension !== expectedDimension)
    return { valid: false, reason: 'UNIT_DIMENSION_MISMATCH' };

  return { valid: true, unit };
}

module.exports = { UNITS, getUnit, validateUnit };
