/**
 * Mapper Module Tests
 * Tests for mapping algorithms that convert digits to angles
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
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
} from './mapper.js';

describe('Mapper Base Class', () => {
  it('should create a base mapper with default options', () => {
    const mapper = new Mapper();
    expect(mapper.base).toBe(10);
    expect(mapper.angleUnit).toBe('degrees');
  });

  it('should create a mapper with custom options', () => {
    const mapper = new Mapper({ base: 16, angleUnit: 'radians' });
    expect(mapper.base).toBe(16);
    expect(mapper.angleUnit).toBe('radians');
  });

  it('should map digit to angle in degrees', () => {
    const mapper = new Mapper();
    const angle = mapper.map(5);
    expect(typeof angle).toBe('number');
  });
});

describe('FixedAngleMapper', () => {
  let mapper;

  beforeEach(() => {
    mapper = new FixedAngleMapper();
  });

  it('should map digit 0 to 0 degrees', () => {
    expect(mapper.map(0)).toBeCloseTo(0, 5);
  });

  it('should map digit 1 to 36 degrees', () => {
    expect(mapper.map(1)).toBeCloseTo(36, 5);
  });

  it('should map digit 5 to 180 degrees', () => {
    expect(mapper.map(5)).toBeCloseTo(180, 5);
  });

  it('should map digit 9 to 324 degrees', () => {
    expect(mapper.map(9)).toBeCloseTo(324, 5);
  });

  it('should handle digits beyond base (mod operation)', () => {
    expect(mapper.map(10)).toBeCloseTo(0, 5); // 10 % 10 = 0
    expect(mapper.map(15)).toBeCloseTo(180, 5); // 15 % 10 = 5
  });

  it('should use 360/base formula for all digits', () => {
    for (let i = 0; i < 10; i++) {
      const angle = mapper.map(i);
      const expected = i * 36;
      expect(angle).toBeCloseTo(expected, 5);
    }
  });
});

describe('SectorMapper', () => {
  let mapper;

  beforeEach(() => {
    mapper = new SectorMapper();
  });

  it('should map digit 0 to sector center (18 degrees)', () => {
    expect(mapper.map(0)).toBeCloseTo(18, 5);
  });

  it('should map digit 1 to sector center (54 degrees)', () => {
    expect(mapper.map(1)).toBeCloseTo(54, 5);
  });

  it('should use correct sector size (36 degrees)', () => {
    const sectorSize = 360 / 10;
    for (let i = 0; i < 10; i++) {
      const angle = mapper.map(i);
      const expected = i * sectorSize + sectorSize / 2;
      expect(angle).toBeCloseTo(expected, 5);
    }
  });
});

describe('RandomMapper', () => {
  it('should produce reproducible results with same seed', () => {
    const mapper1 = new RandomMapper({ seed: 'test-seed' });
    const mapper2 = new RandomMapper({ seed: 'test-seed' });

    for (let i = 0; i < 10; i++) {
      const angle1 = mapper1.map(i);
      const angle2 = mapper2.map(i);
      expect(angle1).toBeCloseTo(angle2, 5);
    }
  });

  it('should produce different results with different seeds', () => {
    const mapper1 = new RandomMapper({ seed: 'seed-1' });
    const mapper2 = new RandomMapper({ seed: 'seed-2' });

    const angle1 = mapper1.map(5);
    const angle2 = mapper2.map(5);
    expect(angle1).not.toBeCloseTo(angle2, 1);
  });

  it('should produce angles within expected range', () => {
    const mapper = new RandomMapper({ seed: 'test' });
    for (let i = 0; i < 10; i++) {
      const angle = mapper.map(i);
      expect(angle).toBeGreaterThanOrEqual(0);
      expect(angle).toBeLessThan(360);
    }
  });
});

describe('CircularMapper', () => {
  it('should map digits to fixed angles when not cumulative', () => {
    const mapper = new CircularMapper({ useCumulative: false });
    for (let i = 0; i < 10; i++) {
      const angle = mapper.map(i, 0);
      expect(angle).toBeCloseTo(i * 36, 5);
    }
  });

  it('should accumulate angles when cumulative mode is enabled', () => {
    const mapper = new CircularMapper({ useCumulative: true });

    const angle1 = mapper.map(1, 0);
    expect(angle1).toBeCloseTo(36, 5);

    const angle2 = mapper.map(2, angle1);
    expect(angle2).toBeCloseTo(108, 5); // 36 + 2*36

    const angle3 = mapper.map(3, angle2);
    expect(angle3).toBeCloseTo(216, 5); // 108 + 3*36
  });

  it('should handle previous angle in cumulative mode', () => {
    const mapper = new CircularMapper({ useCumulative: true });
    const angle = mapper.map(1, 90); // Start from 90
    expect(angle).toBeCloseTo(126, 5); // 90 + 36
  });
});

describe('WilsonMapper', () => {
  let mapper;

  beforeEach(() => {
    mapper = new WilsonMapper();
  });

  it('should create Wilson mapper successfully', () => {
    expect(mapper).toBeDefined();
    expect(mapper.primes).toBeDefined();
  });

  it('should produce 10 different prime-based angles', () => {
    const angles = [];
    for (let i = 0; i < 10; i++) {
      const angle = mapper.map(i, 0);
      angles.push(angle);
      expect(typeof angle).toBe('number');
    }
    // Angles should be distributed across the circle
    expect(angles.some(a => a < 180)).toBe(true);
    expect(angles.some(a => a >= 180)).toBe(true);
  });
});

describe('NaturalMapper', () => {
  let mapper;

  beforeEach(() => {
    mapper = new NaturalMapper();
  });

  it('should map digit 0 to near 0 degrees', () => {
    const angle = mapper.map(0, 0);
    expect(angle).toBeLessThan(1);
  });

  it('should map digit 9 to near 360 degrees', () => {
    const angle = mapper.map(9, 0);
    expect(angle).toBeGreaterThan(350);
  });

  it('should use sine-based nonlinearity', () => {
    const angle5 = mapper.map(5, 0);
    const angle9 = mapper.map(9, 0);
    // With sine-like curve, middle values should be larger
    expect(angle9 - angle5).toBeGreaterThan(100);
  });
});

describe('CustomAngleMapper', () => {
  it('should use custom angles when provided', () => {
    const customAngles = [0, 45, 90, 135, 180, 225, 270, 315, 15, 75];
    const mapper = new CustomAngleMapper({ angles: customAngles });

    for (let i = 0; i < 10; i++) {
      const angle = mapper.map(i, 0);
      expect(angle).toBeCloseTo(customAngles[i], 5);
    }
  });

  it('should fill missing angles with defaults', () => {
    const mapper = new CustomAngleMapper({ angles: [0, 90] });
    // Should fill rest with default values
    const angle = mapper.map(5, 0);
    expect(typeof angle).toBe('number');
  });
});

describe('createMapper Factory Function', () => {
  it('should create FixedAngleMapper with type "fixed"', () => {
    const mapper = createMapper('fixed');
    expect(mapper).toBeInstanceOf(FixedAngleMapper);
  });

  it('should create SectorMapper with type "sector"', () => {
    const mapper = createMapper('sector');
    expect(mapper).toBeInstanceOf(SectorMapper);
  });

  it('should create RandomMapper with type "random"', () => {
    const mapper = createMapper('random');
    expect(mapper).toBeInstanceOf(RandomMapper);
  });

  it('should create CircularMapper with type "circular"', () => {
    const mapper = createMapper('circular');
    expect(mapper).toBeInstanceOf(CircularMapper);
  });

  it('should create WilsonMapper with type "wilson"', () => {
    const mapper = createMapper('wilson');
    expect(mapper).toBeInstanceOf(WilsonMapper);
  });

  it('should create NaturalMapper with type "natural"', () => {
    const mapper = createMapper('natural');
    expect(mapper).toBeInstanceOf(NaturalMapper);
  });

  it('should create CustomAngleMapper with type "custom"', () => {
    const mapper = createMapper('custom', { angles: [0, 90] });
    expect(mapper).toBeInstanceOf(CustomAngleMapper);
  });

  it('should default to FixedAngleMapper for unknown type', () => {
    const mapper = createMapper('unknown');
    expect(mapper).toBeInstanceOf(FixedAngleMapper);
  });

  it('should pass options to mapper constructor', () => {
    const mapper = createMapper('random', { seed: 'my-seed' });
    expect(mapper).toBeInstanceOf(RandomMapper);
  });
});

describe('getMapperTypes Function', () => {
  it('should return array of mapper types', () => {
    const types = getMapperTypes();
    expect(Array.isArray(types)).toBe(true);
  });

  it('should return 7 mapper types', () => {
    const types = getMapperTypes();
    expect(types.length).toBe(7);
  });

  it('should include required mapper types', () => {
    const types = getMapperTypes();
    const typeNames = types.map(t => t.type);
    expect(typeNames).toContain('fixed');
    expect(typeNames).toContain('sector');
    expect(typeNames).toContain('random');
    expect(typeNames).toContain('circular');
    expect(typeNames).toContain('wilson');
    expect(typeNames).toContain('natural');
    expect(typeNames).toContain('custom');
  });

  it('should include name and description for each type', () => {
    const types = getMapperTypes();
    types.forEach(t => {
      expect(t).toHaveProperty('type');
      expect(t).toHaveProperty('name');
      expect(t).toHaveProperty('description');
    });
  });
});
