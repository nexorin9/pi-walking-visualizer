/**
 * Analyzer Module Tests
 * Tests for path statistical analysis
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { Analyzer } from './analyzer.js';

describe('Analyzer', () => {
  let analyzer;

  beforeEach(() => {
    analyzer = new Analyzer();
  });

  describe('Constructor', () => {
    it('should create analyzer with default options', () => {
      expect(analyzer.angleBinSize).toBe(10);
    });

    it('should accept custom angle bin size', () => {
      const customAnalyzer = new Analyzer({ angleBinSize: 5 });
      expect(customAnalyzer.angleBinSize).toBe(5);
    });
  });

  describe('calculatePathStats', () => {
    it('should handle empty path', () => {
      const stats = analyzer.calculatePathStats([]);

      expect(stats.pathLength).toBe(0);
      expect(stats.maxDistance).toBe(0);
      expect(stats.endPointDistance).toBe(0);
      expect(stats.loopCount).toBe(0);
    });

    it('should handle single point path', () => {
      const path = [{ x: 0, y: 0, angle: 0, digit: null }];
      const stats = analyzer.calculatePathStats(path);

      expect(stats.pathLength).toBe(0);
      expect(stats.maxDistance).toBe(0);
      expect(stats.averageTurnAngle).toBe(0);
    });

    it('should calculate path length correctly for straight line', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 2, y: 0, angle: 0, digit: 2 },
        { x: 3, y: 0, angle: 0, digit: 3 },
      ];

      const stats = analyzer.calculatePathStats(path);
      expect(stats.pathLength).toBeCloseTo(3, 5); // 3 steps of length 1
    });

    it('should calculate max distance from origin', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 0, y: 1, angle: 90, digit: 2 }, // Back to origin distance
        { x: 2, y: 2, angle: 45, digit: 3 }, // Distance sqrt(8) ~ 2.83
      ];

      const stats = analyzer.calculatePathStats(path);
      expect(stats.maxDistance).toBeCloseTo(Math.sqrt(8), 5);
    });

    it('should calculate bounding box', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 5, y: 3, angle: 0, digit: 1 },
        { x: -2, y: 7, angle: 0, digit: 2 },
        { x: 1, y: -1, angle: 0, digit: 3 },
      ];

      const stats = analyzer.calculatePathStats(path);
      expect(stats.bounds.minX).toBe(-2);
      expect(stats.bounds.minY).toBe(-1);
      expect(stats.bounds.maxX).toBe(5);
      expect(stats.bounds.maxY).toBe(7);
    });

    it('should calculate total turn angle', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 1, y: 1, angle: 90, digit: 2 },
        { x: 0, y: 1, angle: 180, digit: 3 },
      ];

      const stats = analyzer.calculatePathStats(path);
      // Turn angles: 90, 90 = 180 total
      expect(stats.totalTurnAngle).toBeCloseTo(180, 5);
    });

    it('should calculate average turn angle', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 1, y: 1, angle: 90, digit: 2 },
      ];

      const stats = analyzer.calculatePathStats(path);
      expect(stats.averageTurnAngle).toBeCloseTo(90, 5);
    });
  });

  describe('calculateDigitDistribution', () => {
    it('should count digit frequencies', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 2, y: 0, angle: 0, digit: 1 },
        { x: 3, y: 0, angle: 0, digit: 2 },
        { x: 4, y: 0, angle: 0, digit: 5 },
      ];

      const dist = analyzer.calculateDigitDistribution(path);

      expect(dist.counts[1]).toBe(2);
      expect(dist.counts[2]).toBe(1);
      expect(dist.counts[5]).toBe(1);
    });

    it('should calculate normalized frequencies', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 2, y: 0, angle: 0, digit: 1 },
        { x: 3, y: 0, angle: 0, digit: 2 },
      ];

      const dist = analyzer.calculateDigitDistribution(path);
      // 3 digits total: 1->2, 2->1
      expect(dist.frequencies[1]).toBeCloseTo(2 / 3, 5);
      expect(dist.frequencies[2]).toBeCloseTo(1 / 3, 5);
    });

    it('should calculate Shannon entropy', () => {
      // Uniform distribution should have max entropy
      const path = Array.from({ length: 11 }, (_, i) => ({
        x: i,
        y: 0,
        angle: 0,
        digit: i % 10,
      }));

      const dist = analyzer.calculateDigitDistribution(path);
      // For uniform distribution over 10 digits, entropy should be 1.0
      expect(dist.entropy).toBeCloseTo(1.0, 1);
    });

    it('should handle empty path', () => {
      const dist = analyzer.calculateDigitDistribution([]);
      expect(dist.counts.every(c => c === 0)).toBe(true);
    });
  });

  describe('calculateAngleDistribution', () => {
    it('should distribute angles into bins', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 2, y: 0, angle: 36, digit: 2 },
        { x: 3, y: 0, angle: 72, digit: 3 },
      ];

      const dist = analyzer.calculateAngleDistribution(path);

      expect(dist.bins.length).toBe(36); // 360 / 10
    });

    it('should calculate mean angle', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 2, y: 0, angle: 0, digit: 2 },
      ];

      const dist = analyzer.calculateAngleDistribution(path);
      expect(dist.meanAngle).toBeCloseTo(0, 5);
    });

    it('should normalize angle to 0-360', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 370, digit: 1 }, // Should be treated as 10
      ];

      const dist = analyzer.calculateAngleDistribution(path);
      // Mean should be around 10 degrees
      expect(dist.meanAngle).toBeCloseTo(10, 5);
    });
  });

  describe('calculateLoopCount', () => {
    it('should return 0 for short paths', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 2, y: 0, angle: 0, digit: 2 },
      ];

      expect(analyzer.calculateLoopCount(path)).toBe(0);
    });

    it('should detect self-intersecting paths', () => {
      // Create a path that intersects itself: (0,0) -> (1,0) -> (1,1) -> (0,1) -> (0,0)
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 1, y: 1, angle: 90, digit: 2 },
        { x: 0, y: 1, angle: 180, digit: 3 },
        { x: 0, y: 0, angle: 270, digit: 4 },
      ];

      const loopCount = analyzer.calculateLoopCount(path);
      expect(loopCount).toBeGreaterThan(0);
    });

    it('should not count adjacent segment intersections', () => {
      // A simple V shape shouldn't count as a loop
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 1.5, y: 0.5, angle: 45, digit: 2 },
      ];

      expect(analyzer.calculateLoopCount(path)).toBe(0);
    });
  });

  describe('checkSegmentIntersection', () => {
    it('should detect crossing segments', () => {
      // Segment from (0,0) to (1,1) and segment from (1,0) to (0,1)
      const p1 = { x: 0, y: 0 };
      const p2 = { x: 1, y: 1 };
      const q1 = { x: 1, y: 0 };
      const q2 = { x: 0, y: 1 };

      expect(analyzer.checkSegmentIntersection(p1, p2, q1, q2)).toBe(true);
    });

    it('should not detect non-crossing segments', () => {
      // Parallel segments
      const p1 = { x: 0, y: 0 };
      const p2 = { x: 1, y: 0 };
      const q1 = { x: 0, y: 1 };
      const q2 = { x: 1, y: 1 };

      expect(analyzer.checkSegmentIntersection(p1, p2, q1, q2)).toBe(false);
    });
  });

  describe('orientation and onSegment', () => {
    it('should correctly determine collinear points', () => {
      const p = { x: 0, y: 0 };
      const q = { x: 1, y: 1 };
      const r = { x: 2, y: 2 };

      expect(analyzer.orientation(p, q, r)).toBe(0); // Collinear
    });

    it('should determine clockwise orientation', () => {
      const p = { x: 0, y: 0 };
      const q = { x: 1, y: 0 };
      const r = { x: 0, y: 1 }; // Counterclockwise from pq

      expect(analyzer.orientation(p, q, r)).toBe(2);
    });

    it('should determine onSegment correctly', () => {
      const p = { x: 0, y: 0 };
      const q = { x: 1, y: 1 };
      const r = { x: 2, y: 2 };

      expect(analyzer.onSegment(p, q, r)).toBe(true);
      expect(analyzer.onSegment(p, { x: 3, y: 3 }, r)).toBe(false);
    });
  });

  describe('calculatePathCorrelation', () => {
    it('should return zero for short paths', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
      ];

      const result = analyzer.calculatePathCorrelation(path);
      expect(result.selfSimilarity).toBe(0);
    });

    it('should calculate self-similarity for longer paths', () => {
      // Create a repeating pattern
      const path = [];
      let x = 0, y = 0;
      for (let i = 0; i < 20; i++) {
        path.push({ x, y, angle: 0, digit: i % 10 });
        x += 1;
      }

      const result = analyzer.calculatePathCorrelation(path);
      expect(result.selfSimilarity).toBeGreaterThanOrEqual(0);
    });
  });

  describe('analyzePath', () => {
    it('should return comprehensive statistics', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
        { x: 2, y: 0, angle: 0, digit: 2 },
      ];

      const analysis = analyzer.analyzePath(path);

      expect(analysis).toHaveProperty('pathStats');
      expect(analysis.pathStats).toHaveProperty('pathLength');
      expect(analysis).toHaveProperty('digitDistribution');
      expect(analysis.digitDistribution).toHaveProperty('entropy');
      expect(analysis).toHaveProperty('angleDistribution');
      expect(analysis).toHaveProperty('correlationAnalysis');
    });
  });

  describe('comparePaths', () => {
    it('should compare two similar paths', () => {
      const path1 = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
      ];
      const path2 = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
      ];

      const comparison = analyzer.comparePaths(path1, path2);

      expect(comparison).toHaveProperty('pathDiff');
      expect(comparison.pathDiff.lengthDiff).toBe(0);
    });

    it('should detect different paths', () => {
      const path1 = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
      ];
      const path2 = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 2, y: 0, angle: 0, digit: 1 },
      ];

      const comparison = analyzer.comparePaths(path1, path2);

      expect(comparison.pathDiff.maxDistanceDiff).toBeGreaterThan(0);
    });

    it('should calculate overall similarity', () => {
      const path1 = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
      ];
      const path2 = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: 1 },
      ];

      const comparison = analyzer.comparePaths(path1, path2);
      expect(comparison.overallSimilarity).toBeCloseTo(1, 5);
    });
  });

  describe('calculateDistributionDistance', () => {
    it('should return 0 for identical distributions', () => {
      const dist = [0.1, 0.2, 0.3, 0.4];
      expect(analyzer.calculateDistributionDistance(dist, dist)).toBeCloseTo(0, 5);
    });

    it('should normalize to 0-1 range', () => {
      const dist1 = [1, 0, 0, 0];
      const dist2 = [0, 0, 0, 1];
      expect(analyzer.calculateDistributionDistance(dist1, dist2)).toBeLessThanOrEqual(1);
    });
  });

  describe('calculateAngularDifference', () => {
    it('should handle small angle difference', () => {
      expect(analyzer.calculateAngularDifference(0, 10)).toBe(10);
    });

    it('should handle wrap-around', () => {
      // Difference between 350 and 10 should be 20, not 340
      expect(analyzer.calculateAngularDifference(350, 10)).toBe(20);
    });
  });

  describe('calculateOverallSimilarity', () => {
    it('should return 1 for identical paths', () => {
      const pathDiff = {
        lengthDiff: 0,
        maxDistanceDiff: 0,
        loopCountDiff: 0,
      };
      const digitDistDiff = {
        entropyDiff: 0,
        distributionDistance: 0,
      };
      const angleDistDiff = {
        meanAngleDiff: 0,
        circularVarianceDiff: 0,
      };

      const similarity = analyzer.calculateOverallSimilarity(
        pathDiff,
        digitDistDiff,
        angleDistDiff
      );
      expect(similarity).toBeCloseTo(1, 5);
    });

    it('should return lower score for different paths', () => {
      const pathDiff = {
        lengthDiff: 1000,
        maxDistanceDiff: 1000,
        loopCountDiff: 100,
      };
      const digitDistDiff = {
        entropyDiff: 0.5,
        distributionDistance: 1,
      };
      const angleDistDiff = {
        meanAngleDiff: 180,
        circularVarianceDiff: 1,
      };

      const similarity = analyzer.calculateOverallSimilarity(
        pathDiff,
        digitDistDiff,
        angleDistDiff
      );
      expect(similarity).toBeLessThan(0.5);
    });
  });

  describe('Edge Cases', () => {
    it('should handle path with null digits', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: 1, y: 0, angle: 0, digit: null },
      ];

      const dist = analyzer.calculateDigitDistribution(path);
      expect(dist.counts.every(c => c === 0)).toBe(true);
    });

    it('should handle single point analysis', () => {
      const path = [{ x: 0, y: 0, angle: 0, digit: null }];

      const analysis = analyzer.analyzePath(path);
      expect(analysis.pathStats.pathLength).toBe(0);
      expect(analysis.digitDistribution.entropy).toBe(0);
    });

    it('should handle negative coordinates', () => {
      const path = [
        { x: 0, y: 0, angle: 0, digit: null },
        { x: -1, y: 0, angle: 180, digit: 1 },
        { x: -1, y: -1, angle: 270, digit: 2 },
      ];

      const stats = analyzer.calculatePathStats(path);
      expect(stats.bounds.minX).toBe(-1);
      expect(stats.bounds.minY).toBe(-1);
    });
  });
});
