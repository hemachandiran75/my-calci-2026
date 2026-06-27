/**
 * AuraCalc Unit Converter Engine
 * Handles unit conversion across Length, Weight, Temperature, Area, and Speed.
 */

const CONVERSION_DATA = {
  length: {
    base: 'm',
    units: {
      m: { name: 'Meters (m)', rate: 1.0 },
      km: { name: 'Kilometers (km)', rate: 1000.0 },
      cm: { name: 'Centimeters (cm)', rate: 0.01 },
      mm: { name: 'Millimeters (mm)', rate: 0.001 },
      mi: { name: 'Miles (mi)', rate: 1609.344 },
      yd: { name: 'Yards (yd)', rate: 0.9144 },
      ft: { name: 'Feet (ft)', rate: 0.3048 },
      in: { name: 'Inches (in)', rate: 0.0254 }
    }
  },
  weight: {
    base: 'kg',
    units: {
      kg: { name: 'Kilograms (kg)', rate: 1.0 },
      g: { name: 'Grams (g)', rate: 0.001 },
      lb: { name: 'Pounds (lb)', rate: 0.45359237 },
      oz: { name: 'Ounces (oz)', rate: 0.028349523 },
      t: { name: 'Metric Tons (t)', rate: 1000.0 }
    }
  },
  temperature: {
    // Custom calculation required due to offset differences
    units: {
      C: { name: 'Celsius (°C)' },
      F: { name: 'Fahrenheit (°F)' },
      K: { name: 'Kelvin (K)' }
    }
  },
  area: {
    base: 'm2',
    units: {
      m2: { name: 'Square Meters (m²)', rate: 1.0 },
      km2: { name: 'Square Kilometers (km²)', rate: 1000000.0 },
      mi2: { name: 'Square Miles (mi²)', rate: 2589988.11 },
      ft2: { name: 'Square Feet (ft²)', rate: 0.09290304 },
      ac: { name: 'Acres (ac)', rate: 4046.85642 },
      ha: { name: 'Hectares (ha)', rate: 10000.0 }
    }
  },
  speed: {
    base: 'm_s',
    units: {
      m_s: { name: 'Meters / Second (m/s)', rate: 1.0 },
      km_h: { name: 'Kilometers / Hour (km/h)', rate: 1 / 3.6 },
      mph: { name: 'Miles / Hour (mph)', rate: 0.44704 },
      knots: { name: 'Knots (kt)', rate: 0.514444 }
    }
  }
};

class UnitConverter {
  static convert(value, category, fromUnit, toUnit) {
    if (isNaN(value)) return 0;
    
    // Handle temperature conversions separately due to non-linear rates
    if (category === 'temperature') {
      return this.convertTemperature(value, fromUnit, toUnit);
    }
    
    const catData = CONVERSION_DATA[category];
    if (!catData || !catData.units[fromUnit] || !catData.units[toUnit]) {
      return 0;
    }
    
    const fromRate = catData.units[fromUnit].rate;
    const toRate = catData.units[toUnit].rate;
    
    // Convert to base unit first, then convert base to target unit
    const valueInBase = value * fromRate;
    const rawResult = valueInBase / toRate;
    
    return this.formatResult(rawResult);
  }

  static convertTemperature(value, from, to) {
    let celsius;
    
    // Convert source unit to Celsius
    switch (from) {
      case 'C':
        celsius = value;
        break;
      case 'F':
        celsius = (value - 32) * (5 / 9);
        break;
      case 'K':
        celsius = value - 273.15;
        break;
      default:
        return 0;
    }
    
    // Convert Celsius to destination unit
    let result;
    switch (to) {
      case 'C':
        result = celsius;
        break;
      case 'F':
        result = celsius * (9 / 5) + 32;
        break;
      case 'K':
        result = celsius + 273.15;
        break;
      default:
        return 0;
    }
    
    return this.formatResult(result);
  }

  static formatResult(val) {
    // Avoid float inaccuracies (e.g. 0.000000000004)
    const result = parseFloat(val.toPrecision(12));
    
    // Clean trailing decimals if long
    const resultStr = result.toString();
    if (resultStr.includes('.')) {
      const parts = resultStr.split('.');
      if (parts[1].length > 8) {
        return parseFloat(result.toFixed(8));
      }
    }
    return result;
  }
}
