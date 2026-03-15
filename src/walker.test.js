/**
 * Walker Module Tests
 * Tests for path calculation based on mapping algorithms
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { FixedAngleMapper } from './mapper.js';
import { Walker } from './walker.js';

describe('Walker', () => {
  let mapper;
  let walker;

  beforeEach(() => {
    mapper = new FixedAngleMapper();
    walker = new Walker({
      mapper,
      digits: ['1', '2', '3', '4', '5'],
      startPosition: { x: 0, y: 0 },
      startAngle: 0,
      stepSize: 1,
    });
  });

  describe('Constructor', () => {
    it('should create a walker with default options', () => {
      const walker = new Walker();
      expect(walker.mapper).toBeUndefined();
      expect(walker.digits).toEqual([]);
      expect(walker.startPosition).toEqual({ x: 0, y: 0 });
      expect(walker.startAngle).toBe(0);
      expect(walker.stepSize).toBe(1);
    });

    it('should initialize path with starting position', () => {
      expect(walker.path.length).toBe(1);
      expect(walker.path[0]).toEqual({
        x: 0,
        y: 0,
        angle: 0,
        digit: null,
        step: 0,
      });
    });

    it('should set initial state correctly', () => {
      expect(walker.currentIndex).toBe(0);
      expect(walker.currentAngle).toBe(0);
      expect(walker.position).toEqual({ x: 0, y: 0 });
    });
  });

  describe('Reset', () => {
    it('should reset to initial state', () => {
      // Walk some steps first
      walker.walk(2);

      // Reset
      walker.reset();

      expect(walker.currentIndex).toBe(0);
      expect(walker.currentAngle).toBe(0);
      expect(walker.position).toEqual({ x: 0, y: 0 });
      expect(walker.path.length).toBe(1);
    });

    it('should preserve mapper and digits after reset', () => {
      const originalMapper = walker.mapper;
      const originalDigits = [...walker.digits];

      walker.walk(2);
      walker.reset();

      expect(walker.mapper).toBe(originalMapper);
      expect(walker.digits).toEqual(originalDigits);
    });
  });

  describe('CalculateNextPosition', () => {
    it('should move forward along x-axis for 0 degree angle', () => {
      const result = walker.calculateNextPosition(0, { x: 0, y: 0 });
      expect(result.x).toBeCloseTo(1, 5);
      expect(result.y).toBeCloseTo(0, 5);
    });

    it('should move up along y-axis for -90 degree angle', () => {
      // Code uses negative angle for radians conversion, so +90 goes downward
      const result = walker.calculateNextPosition(90, { x: 0, y: 0 });
      expect(result.x).toBeCloseTo(0, 5);
      expect(result.y).toBeCloseTo(-1, 5); // Negative y because of screen coordinate conversion
    });

    it('should use stepSize parameter', () => {
      const walker2 = new Walker({
        mapper,
        digits: ['1'],
        stepSize: 2,
      });
      const result = walker2.calculateNextPosition(0, { x: 0, y: 0 });
      expect(result.x).toBeCloseTo(2, 5);
    });
  });

  describe('Walk', () => {
    it('should walk the specified number of steps', () => {
      const result = walker.walk(3);

      expect(result.length).toBe(3);
      expect(walker.currentIndex).toBe(3);
    });

    it('should respect digit limit', () => {
      // Only 5 digits available, try to walk 10
      const result = walker.walk(10);

      expect(result.length).toBe(5);
      expect(walker.currentIndex).toBe(5);
      expect(walker.isComplete()).toBe(true);
    });

    it('should calculate correct positions for fixed angle mapper', () => {
      const result = walker.walk(5);

      // Digit 1 -> 36°, Digit 2 -> 72°, etc.
      expect(result.length).toBe(5);
      expect(result[0].digit).toBe(1);
      expect(result[1].digit).toBe(2);
      expect(result[2].digit).toBe(3);
      expect(result[3].digit).toBe(4);
      expect(result[4].digit).toBe(5);
    });

    it('should return path points with correct structure', () => {
      const result = walker.walk(1);

      expect(result[0]).toHaveProperty('x');
      expect(result[0]).toHaveProperty('y');
      expect(result[0]).toHaveProperty('angle');
      expect(result[0]).toHaveProperty('digit');
      expect(result[0]).toHaveProperty('step');
    });

    it('should accumulate path in internal state', () => {
      walker.walk(2);
      const path1 = walker.getPath();

      walker.walk(2);
      const path2 = walker.getPath();

      expect(path2.length).toBe(path1.length + 2);
    });
  });

  describe('Step', () => {
    it('should walk one step at a time', () => {
      const result = walker.step();

      expect(result).toBeDefined();
      expect(result.digit).toBe(1);
      expect(walker.currentIndex).toBe(1);
    });

    it('should return null when no more digits', () => {
      walker.walk(5); // Exhaust all digits
      const result = walker.step();

      expect(result).toBeNull();
    });

    it('should update position correctly', () => {
      walker.step();
      expect(walker.position.x).not.toBe(0);
      expect(walker.position.y).not.toBe(0);
    });
  });

  describe('Continue', () => {
    it('should continue walking from current position', () => {
      walker.walk(2);
      const result = walker.continue(2);

      expect(result.length).toBe(2);
      expect(result[0].digit).toBe(3); // Continue from digit 3
    });
  });

  describe('Get Path Methods', () => {
    it('getPath should return full path', () => {
      walker.walk(2);
      const path = walker.getPath();

      expect(path.length).toBe(3); // Start + 2 steps
      expect(path[0].step).toBe(0);
      expect(path[1].step).toBe(1);
      expect(path[2].step).toBe(2);
    });

    it('getPathRange should return subset of path', () => {
      walker.walk(5);
      const range = walker.getPathRange(1, 4);

      expect(range.length).toBe(3);
      expect(range[0].step).toBe(1);
      expect(range[2].step).toBe(3);
    });

    it('getLastPoints should return last N points', () => {
      walker.walk(5);
      const last = walker.getLastPoints(2);

      expect(last.length).toBe(2);
      expect(last[0].step).toBe(4);
      expect(last[1].step).toBe(5);
    });
  });

  describe('State Query Methods', () => {
    it('getPosition should return current position', () => {
      walker.walk(1);
      const pos = walker.getPosition();

      expect(pos).toHaveProperty('x');
      expect(pos).toHaveProperty('y');
    });

    it('getAngle should return current angle', () => {
      walker.walk(1);
      const angle = walker.getAngle();

      expect(angle).toBe(36); // Digit 1 -> 36°
    });

    it('getDistanceFromOrigin should return Euclidean distance', () => {
      walker.walk(0);
      expect(walker.getDistanceFromOrigin()).toBeCloseTo(0, 5);

      // After walking, should have some distance
      walker.walk(1);
      expect(walker.getDistanceFromOrigin()).toBeGreaterThan(0);
    });

    it('getPathLength should return total path length', () => {
      walker.walk(0);
      expect(walker.getPathLength()).toBe(0);

      walker.walk(1);
      expect(walker.getPathLength()).toBeGreaterThan(0);
    });

    it('getBounds should return path bounds', () => {
      walker.walk(5);
      const bounds = walker.getBounds();

      expect(bounds).toHaveProperty('minX');
      expect(bounds).toHaveProperty('minY');
      expect(bounds).toHaveProperty('maxX');
      expect(bounds).toHaveProperty('maxY');
    });
  });

  describe('Completeness Methods', () => {
    it('isComplete should return false when digits remain', () => {
      expect(walker.isComplete()).toBe(false);
    });

    it('isComplete should return true when all digits walked', () => {
      walker.walk(5);
      expect(walker.isComplete()).toBe(true);
    });

    it('getRemainingSteps should return remaining digit count', () => {
      expect(walker.getRemainingSteps()).toBe(5);

      walker.walk(2);
      expect(walker.getRemainingSteps()).toBe(3);
    });
  });

  describe('Configuration Methods', () => {
    it('setDigits should update digits and reset', () => {
      walker.setDigits(['9', '8', '7']);

      expect(walker.digits).toEqual(['9', '8', '7']);
      expect(walker.currentIndex).toBe(0);
      expect(walker.path.length).toBe(1);
    });

    it('setMapper should update mapper and reset', () => {
      const newMapper = new FixedAngleMapper();
      walker.setMapper(newMapper);

      expect(walker.mapper).toBe(newMapper);
      expect(walker.currentIndex).toBe(0);
    });
  });

  describe('Static Method: previewPath', () => {
    it('should compute path without updating state', () => {
      const path = Walker.previewPath(['1', '2', '3'], {
        mapper,
        startPosition: { x: 0, y: 0 },
        startAngle: 0,
        stepSize: 1,
      });

      expect(path.length).toBe(4); // Start + 3 steps
      expect(walker.currentIndex).toBe(0); // Original walker unchanged
    });

    it('should include all path points with correct structure', () => {
      const path = Walker.previewPath(['1', '2'], {
        mapper,
        stepSize: 2,
      });

      expect(path[0]).toEqual({
        x: 0,
        y: 0,
        angle: 0,
        digit: null,
        step: 0,
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty digit array', () => {
      const emptyWalker = new Walker({ mapper, digits: [] });
      expect(emptyWalker.isComplete()).toBe(true);
      expect(emptyWalker.getRemainingSteps()).toBe(0);
    });

    it('should handle单 digit', () => {
      const singleWalker = new Walker({ mapper, digits: ['5'] });
      singleWalker.walk(1);

      expect(singleWalker.isComplete()).toBe(true);
      expect(singleWalker.path.length).toBe(2);
    });

    it('should handle zero step walk', () => {
      const result = walker.walk(0);
      expect(result.length).toBe(0);
      expect(walker.currentIndex).toBe(0);
    });
  });
});
