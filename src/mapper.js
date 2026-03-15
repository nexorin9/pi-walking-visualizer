/**
 * Path Mapping Algorithms
 * Maps digits (0-9) to转向 angles for pi walking visualization
 */

/**
 * Base class for all mappers
 */
export class Mapper {
  /**
   * @param {Object} options - Mapper options
   * @param {number} options.base - Number of possible digits (default: 10 for 0-9)
   * @param {number} options.angleUnit - Angle unit ('degrees' or 'radians') (default: 'degrees')
   */
  constructor(options = {}) {
    this.base = options.base ?? 10;
    this.angleUnit = options.angleUnit ?? 'degrees';
  }

  /**
   * Map a digit to an angle
   * @param {number|string} digit - The digit to map (0 to base-1)
   * @param {number} previousAngle - The previous angle for context-aware mapping
   * @returns {number} The mapped angle in degrees
   */
  map(digit, previousAngle = 0) {
    const angle = this._mapInternal(digit, previousAngle);
    return this._convertToDegrees(angle);
  }

  /**
   * Internal mapping implementation - to be overridden by subclasses
   * @param {number|string} digit - The digit to map
   * @param {number} previousAngle - Previous angle
   * @returns {number} Angle in the mapper's native unit
   */
  _mapInternal(digit, previousAngle) {
    return 0;
  }

  /**
   * Convert angle to degrees
   * @param {number} angle - Angle in native unit
   * @returns {number} Angle in degrees
   */
  _convertToDegrees(angle) {
    if (this.angleUnit === 'radians') {
      return (angle * 180) / Math.PI;
    }
    return angle;
  }
}

/**
 * Fixed Angle Mapper
 * Maps digits 0-9 to fixed angles: 0, 36, 72, 108, ... degrees
 * Each digit gets a fixed angle based on: digit * (360 / base)
 */
export class FixedAngleMapper extends Mapper {
  constructor(options = {}) {
    super(options);
  }

  _mapInternal(digit, previousAngle) {
    const d = parseInt(digit, 10) % this.base;
    // Fixed angle per digit: 0°, 36°, 72°, ... for base 10
    return d * (360 / this.base);
  }
}

/**
 * Sector Mapper
 * Maps digits to sector-based angles
 * Divides 360° into 'base' number of sectors
 * Each sector covers a range of angles
 */
export class SectorMapper extends Mapper {
  constructor(options = {}) {
    super(options);
    this.sectorSize = 360 / this.base;
  }

  _mapInternal(digit, previousAngle) {
    const d = parseInt(digit, 10) % this.base;
    // Return the center angle of the sector
    // Sector 0: [-18, 18], Sector 1: [18, 54], etc.
    // Center: sector * sectorSize + halfSectorSize
    return d * this.sectorSize + (this.sectorSize / 2);
  }
}

/**
 * Random Mapper
 * Maps same digit to potentially different angles
 * Uses a seeded random generator for reproducibility
 */
export class RandomMapper extends Mapper {
  constructor(options = {}) {
    super(options);
    // Create a seed based on the mapper identity for reproducibility
    this.seed = options.seed || 'randomMapperSeed';
    this.seeds = this._generateSeeds();
  }

  /**
   * Generate random seeds for each digit
   */
  _generateSeeds() {
    const seeds = {};
    for (let i = 0; i < this.base; i++) {
      seeds[i] = this._hashToSeed(`${this.seed}:digit:${i}`);
    }
    return seeds;
  }

  /**
   * Simple hash function to convert string to seed
   */
  _hashToSeed(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  /**
   * Linear Congruential Generator for reproducible random
   */
  _lcg(seed) {
    let state = seed;
    return () => {
      state = (state * 9301 + 49297) % 233280;
      return state / 233280;
    };
  }

  _mapInternal(digit, previousAngle) {
    const d = parseInt(digit, 10) % this.base;
    const seed = this.seeds[d];
    const rand = this._lcg(seed);

    // Map to random angle within the full 0-360 range
    // But weighted towards different angles based on digit
    const baseAngle = d * (360 / this.base);
    const randomOffset = (rand() - 0.5) * (360 / this.base);
    const rawAngle = baseAngle + randomOffset;

    // Normalize to [0, 360) range
    return ((rawAngle % 360) + 360) % 360;
  }
}

/**
 * Circular Mapper
 * Maps digits as circular angle offsets
 * Each digit represents an angle offset from 0
 */
export class CircularMapper extends Mapper {
  constructor(options = {}) {
    super(options);
    this.useCumulative = options.useCumulative ?? false;
  }

  _mapInternal(digit, previousAngle) {
    const d = parseInt(digit, 10) % this.base;

    if (this.useCumulative) {
      // Cumulative: each digit adds to previous angle
      // This creates more continuous paths
      return previousAngle + d * (360 / this.base);
    } else {
      // Direct mapping: each digit maps to fixed angle
      return d * (360 / this.base);
    }
  }
}

/**
 * Wilson Mapper (Bonus: Additional interesting mapping)
 * Based on prime number wheel patterns
 * Creates more intricate patterns
 */
export class WilsonMapper extends Mapper {
  constructor(options = {}) {
    super(options);
    // Use prime-related offsets for more interesting patterns
    this.primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
  }

  _mapInternal(digit, previousAngle) {
    const d = parseInt(digit, 10) % this.base;
    // Prime-based offset adds complexity
    const primeOffset = this.primes[d % this.primes.length];
    const baseAngle = d * (360 / this.base);
    // Add interaction with previous angle for more organic feel
    return baseAngle + primeOffset * (previousAngle / 360);
  }
}

/**
 * Natural Mapper (Bonus)
 * Maps based on natural patterns found in nature
 * Uses sine-basedimento for more organic curves
 */
export class NaturalMapper extends Mapper {
  constructor(options = {}) {
    super(options);
  }

  _mapInternal(digit, previousAngle) {
    const d = parseInt(digit, 10) % this.base;

    // Use sine function to create natural-looking curves
    // Map digit to angle using sine-based nonlinearity
    const normalized = d / (this.base - 1); // 0 to 1
    const sineAdjusted = (Math.sin(normalized * Math.PI - Math.PI / 2) + 1) / 2;

    return sineAdjusted * 360;
  }
}

/**
 * Custom Angle Mapper
 * Allows user to define custom angle mappings
 */
export class CustomAngleMapper extends Mapper {
  constructor(options = {}) {
    super(options);
    this.angles = options.angles || [];
    // Ensure we have enough angles for all digits
    while (this.angles.length < this.base) {
      this.angles.push(this.angles.length * (360 / this.base));
    }
  }

  _mapInternal(digit, previousAngle) {
    const d = parseInt(digit, 10) % this.base;
    return this.angles[d];
  }
}

/**
 * Factory function to create mappers
 */
export function createMapper(type, options = {}) {
  switch (type) {
    case 'fixed':
      return new FixedAngleMapper(options);
    case 'sector':
      return new SectorMapper(options);
    case 'random':
      return new RandomMapper(options);
    case 'circular':
      return new CircularMapper(options);
    case 'wilson':
      return new WilsonMapper(options);
    case 'natural':
      return new NaturalMapper(options);
    case 'custom':
      return new CustomAngleMapper(options);
    default:
      return new FixedAngleMapper(options);
  }
}

/**
 * Get list of all available mapper types
 */
export function getMapperTypes() {
  return [
    { type: 'fixed', name: 'Fixed Angle', description: 'Fixed angles: 0°, 36°, 72°, ...' },
    { type: 'sector', name: 'Sector', description: 'Sector-based angle mapping' },
    { type: 'random', name: 'Random', description: 'Random angle per occurrence' },
    { type: 'circular', name: 'Circular', description: 'Circular angle offsets' },
    { type: 'wilson', name: 'Wilson', description: 'Prime-based intricate patterns' },
    { type: 'natural', name: 'Natural', description: 'Sine-based organic curves' },
    { type: 'custom', name: 'Custom', description: 'User-defined angles' },
  ];
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingMappers = {
    Mapper,
    FixedAngleMapper,
    SectorMapper,
    RandomMapper,
    CircularMapper,
    WilsonMapper,
    NaturalMapper,
    CustomAngleMapper,
    createMapper,
    getMapperTypes,
  };
}
