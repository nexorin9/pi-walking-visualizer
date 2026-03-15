/**
 * Path Analysis Module
 * Provides statistical analysis and visualization for pi-walking paths
 */

/**
 * Path Statistics
 * @typedef {Object} PathStats
 * @property {number} pathLength - Total path length (sum of all step distances)
 * @property {number} maxDistance - Maximum distance from origin
 * @property {number} endPointDistance - Distance of end point from origin
 * @property {number} loopCount - Number of times path crosses itself
 * @property {number} boundingWidth - Width of path bounding box
 * @property {number} boundingHeight - Height of path bounding box
 * @property {Object} bounds - Path bounds {minX, minY, maxX, maxY}
 * @property {number} averageTurnAngle - Average absolute turn angle
 * @property {number} totalTurnAngle - Total absolute turn angle
 */

/**
 * Digit Distribution
 * @typedef {Object} DigitDistribution
 * @property {number[]} counts - Count of each digit (0-9)
 * @property {number[]} frequencies - Frequency of each digit (0-1)
 * @property {number} entropy - Shannon entropy of digit distribution
 */

/**
 * Angle Distribution
 * @typedef {Object} AngleDistribution
 * @property {number[]} bins - Angle distribution in 36 bins (0-360 degrees)
 * @property {number} meanAngle - Mean angle
 * @property {number} variance - Angle variance
 * @property {number} circularVariance - Circular variance
 */

/**
 * Analyzer class for path statistical analysis
 */
export class Analyzer {
  /**
   * @param {Object} options - Analyzer options
   * @param {number} options.angleBinSize - Size of angle bins in degrees (default: 10)
   */
  constructor(options = {}) {
    this.angleBinSize = options.angleBinSize ?? 10;
  }

  /**
   * Calculate basic path statistics
   * @param {Array} path - Path array [{x, y, angle, digit}, ...]
   * @returns {PathStats} Path statistics
   */
  calculatePathStats(path) {
    if (!path || path.length === 0) {
      return {
        pathLength: 0,
        maxDistance: 0,
        endPointDistance: 0,
        loopCount: 0,
        boundingWidth: 0,
        boundingHeight: 0,
        bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
        averageTurnAngle: 0,
        totalTurnAngle: 0,
      };
    }

    // Calculate path length (sum of all step distances)
    let pathLength = 0;
    for (let i = 1; i < path.length; i++) {
      const prev = path[i - 1];
      const curr = path[i];
      pathLength += Math.sqrt(
        (curr.x - prev.x) ** 2 + (curr.y - prev.y) ** 2
      );
    }

    // Calculate distance from origin for each point
    let maxDistance = 0;
    let endPointDistance = 0;
    let totalTurnAngle = 0;

    for (let i = 0; i < path.length; i++) {
      const point = path[i];
      const distFromOrigin = Math.sqrt(point.x ** 2 + point.y ** 2);

      if (i > 0) {
        const prevAngle = path[i - 1].angle || 0;
        const currentAngle = point.angle || 0;
        // Calculate absolute turn angle
        const turnAngle = Math.abs(currentAngle - prevAngle);
        // Normalize to 0-180
        const normalizedTurn = Math.min(turnAngle, 360 - turnAngle);
        totalTurnAngle += normalizedTurn;
      }

      if (distFromOrigin > maxDistance) {
        maxDistance = distFromOrigin;
      }

      if (i === path.length - 1) {
        endPointDistance = distFromOrigin;
      }
    }

    const averageTurnAngle = path.length > 2
      ? totalTurnAngle / (path.length - 2)
      : 0;

    // Calculate bounding box
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const point of path) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }

    const boundingWidth = maxX - minX;
    const boundingHeight = maxY - minY;

    // Calculate loop count (self-intersections)
    const loopCount = this.calculateLoopCount(path);

    return {
      pathLength,
      maxDistance,
      endPointDistance,
      loopCount,
      boundingWidth,
      boundingHeight,
      bounds: { minX, minY, maxX, maxY },
      averageTurnAngle,
      totalTurnAngle,
    };
  }

  /**
   * Estimate loop count (self-intersections)
   * Uses a simplified algorithm that checks segment intersections
   * @param {Array} path - Path array
   * @returns {number} Estimated number of loops
   */
  calculateLoopCount(path) {
    if (path.length < 4) {return 0;}

    let loopCount = 0;
    const segmentCount = path.length - 1;

    // Check for self-intersections
    // Only check non-adjacent segments to avoid false positives
    for (let i = 0; i < segmentCount - 2; i++) {
      for (let j = i + 2; j < segmentCount; j++) {
        if (this.checkSegmentIntersection(
          path[i],
          path[i + 1],
          path[j],
          path[j + 1]
        )) {
          loopCount++;
        }
      }
    }

    return loopCount;
  }

  /**
   * Check if two line segments intersect
   * @param {Object} p1 - First segment start point
   * @param {Object} p2 - First segment end point
   * @param {Object} q1 - Second segment start point
   * @param {Object} q2 - Second segment end point
   * @returns {boolean} True if segments intersect
   */
  checkSegmentIntersection(p1, p2, q1, q2) {
    const o1 = this.orientation(p1, p2, q1);
    const o2 = this.orientation(p1, p2, q2);
    const o3 = this.orientation(q1, q2, p1);
    const o4 = this.orientation(q1, q2, p2);

    // General case
    if (o1 !== o2 && o3 !== o4) {return true;}

    // Special cases (collinear points)
    if (o1 === 0 && this.onSegment(p1, q1, p2)) {return true;}
    if (o2 === 0 && this.onSegment(p1, q2, p2)) {return true;}
    if (o3 === 0 && this.onSegment(q1, p1, q2)) {return true;}
    if (o4 === 0 && this.onSegment(q1, p2, q2)) {return true;}

    return false;
  }

  /**
   * Get orientation of ordered triple (p, q, r)
   * @param {Object} p - First point
   * @param {Object} q - Second point
   * @param {Object} r - Third point
   * @returns {number} 0 = collinear, 1 = clockwise, 2 = counterclockwise
   */
  orientation(p, q, r) {
    const val = (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
    if (val === 0) {return 0;}
    return val > 0 ? 1 : 2;
  }

  /**
   * Check if point q lies on segment pr
   * @param {Object} p - Segment start
   * @param {Object} q - Point to check
   * @param {Object} r - Segment end
   * @returns {boolean} True if q lies on segment pr
   */
  onSegment(p, q, r) {
    return q.x <= Math.max(p.x, r.x) &&
           q.x >= Math.min(p.x, r.x) &&
           q.y <= Math.max(p.y, r.y) &&
           q.y >= Math.min(p.y, r.y);
  }

  /**
   * Calculate digit distribution
   * @param {Array} path - Path array with digit property
   * @returns {DigitDistribution} Digit distribution statistics
   */
  calculateDigitDistribution(path) {
    const counts = new Array(10).fill(0);
    const totalDigits = path.length - 1; // Exclude starting point

    // Count digit occurrences
    for (let i = 1; i < path.length; i++) {
      const digit = path[i].digit;
      if (digit !== null && digit !== undefined) {
        counts[digit]++;
      }
    }

    // Calculate frequencies
    const frequencies = counts.map(count => totalDigits > 0 ? count / totalDigits : 0);

    // Calculate Shannon entropy
    let entropy = 0;
    for (const freq of frequencies) {
      if (freq > 0) {
        entropy -= freq * Math.log2(freq);
      }
    }
    // Normalize entropy to 0-1 range (max entropy for 10 digits is log2(10) ≈ 3.32)
    const maxEntropy = Math.log2(10);
    const normalizedEntropy = maxEntropy > 0 ? entropy / maxEntropy : 0;

    return {
      counts,
      frequencies,
      entropy: normalizedEntropy,
    };
  }

  /**
   * Calculate angle distribution
   * @param {Array} path - Path array with angle property
   * @returns {AngleDistribution} Angle distribution statistics
   */
  calculateAngleDistribution(path) {
    const numBins = 360 / this.angleBinSize;
    const bins = new Array(numBins).fill(0);

    // Count angles in each bin
    for (let i = 1; i < path.length; i++) {
      const angle = path[i].angle || 0;
      // Normalize angle to 0-360
      const normalizedAngle = (angle % 360 + 360) % 360;
      const binIndex = Math.floor(normalizedAngle / this.angleBinSize);
      bins[binIndex]++;
    }

    // Normalize bins to frequencies
    const totalAngles = path.length - 1;
    const normalizedBins = bins.map(count => totalAngles > 0 ? count / totalAngles : 0);

    // Calculate mean angle
    let sumX = 0, sumY = 0;
    for (let i = 1; i < path.length; i++) {
      const angle = path[i].angle || 0;
      const radians = angle * (Math.PI / 180);
      sumX += Math.cos(radians);
      sumY += Math.sin(radians);
    }
    const meanX = sumX / totalAngles;
    const meanY = sumY / totalAngles;
    const meanAngle = (Math.atan2(meanY, meanX) * 180 / Math.PI + 360) % 360;

    // Calculate angular variance
    let sumSqDiff = 0;
    for (let i = 1; i < path.length; i++) {
      const angle = path[i].angle || 0;
      // Calculate shortest distance to mean angle
      const diff = (angle - meanAngle + 180) % 360 - 180;
      sumSqDiff += diff * diff;
    }
    const variance = totalAngles > 1 ? sumSqDiff / (totalAngles - 1) : 0;

    // Circular variance (1 - R, where R is the magnitude of mean vector)
    const R = Math.sqrt(meanX * meanX + meanY * meanY);
    const circularVariance = 1 - R;

    return {
      bins: normalizedBins,
      binSize: this.angleBinSize,
      meanAngle,
      variance,
      circularVariance,
    };
  }

  /**
   * Calculate_fft-like correlation for path analysis
   * Analyzes path regularity and patterns
   * @param {Array} path - Path array
   * @returns {Object} Correlation analysis results
   */
  calculatePathCorrelation(path) {
    if (path.length < 10) {
      return {
        selfSimilarity: 0,
        periodicityScore: 0,
        entropy: 0,
      };
    }

    // Calculate distances from origin
    const distances = path.map(p => Math.sqrt(p.x ** 2 + p.y ** 2));

    // Normalize distances
    const meanDist = distances.reduce((a, b) => a + b, 0) / distances.length;
    const stdDist = Math.sqrt(
      distances.map(d => (d - meanDist) ** 2).reduce((a, b) => a + b, 0) / distances.length
    );
    const normalizedDist = distances.map(d => (d - meanDist) / (stdDist || 1));

    // Calculate autocorrelation at different lags
    const maxLag = Math.min(path.length - 10, 100);
    let maxAutocorr = 0;

    for (let lag = 1; lag < maxLag; lag++) {
      let autocorr = 0;
      const count = distances.length - lag;
      for (let i = 0; i < count; i++) {
        autocorr += normalizedDist[i] * normalizedDist[i + lag];
      }
      autocorr /= count;
      maxAutocorr = Math.max(maxAutocorr, Math.abs(autocorr));
    }

    // Calculate turning angle entropy
    const turnAngles = [];
    for (let i = 2; i < path.length; i++) {
      const prevAngle = path[i - 1].angle || 0;
      const currAngle = path[i].angle || 0;
      const turn = (currAngle - prevAngle + 180) % 360 - 180;
      turnAngles.push(Math.abs(turn));
    }

    // Calculate entropy of turn angles
    const numTurnBins = 18;
    const turnBins = new Array(numTurnBins).fill(0);
    turnAngles.forEach(angle => {
      const bin = Math.min(Math.floor(angle / 10), numTurnBins - 1);
      turnBins[bin]++;
    });

    let turnEntropy = 0;
    const totalTurns = turnAngles.length;
    turnBins.forEach(count => {
      if (count > 0) {
        const freq = count / totalTurns;
        turnEntropy -= freq * Math.log2(freq);
      }
    });

    return {
      selfSimilarity: maxAutocorr,
      periodicityScore: maxAutocorr, // Simplified periodicity metric
      entropy: turnEntropy / Math.log2(numTurnBins), // Normalized entropy
    };
  }

  /**
   * Calculate comprehensive statistics for a path
   * @param {Array} path - Path array
   * @returns {Object} Complete statistics object
   */
  analyzePath(path) {
    const pathStats = this.calculatePathStats(path);
    const digitDist = this.calculateDigitDistribution(path);
    const angleDist = this.calculateAngleDistribution(path);
    const correlation = this.calculatePathCorrelation(path);

    return {
      pathStats,
      digitDistribution: digitDist,
      angleDistribution: angleDist,
      correlationAnalysis: correlation,
    };
  }

  /**
   * Compare two paths statistically
   * @param {Array} path1 - First path
   * @param {Array} path2 - Second path
   * @returns {Object} Comparison statistics
   */
  comparePaths(path1, path2) {
    const stats1 = this.analyzePath(path1);
    const stats2 = this.analyzePath(path2);

    // Calculate differences
    const pathDiff = {
      lengthDiff: Math.abs(path1.length - path2.length),
      maxDistanceDiff: Math.abs(stats1.pathStats.maxDistance - stats2.pathStats.maxDistance),
      endPointDistanceDiff: Math.abs(stats1.pathStats.endPointDistance - stats2.pathStats.endPointDistance),
      loopCountDiff: Math.abs(stats1.pathStats.loopCount - stats2.pathStats.loopCount),
      averageTurnDiff: Math.abs(stats1.pathStats.averageTurnAngle - stats2.pathStats.averageTurnAngle),
    };

    const digitDistDiff = {
      entropyDiff: Math.abs(stats1.digitDistribution.entropy - stats2.digitDistribution.entropy),
      // Calculate chi-squared-like distance between distributions
      distributionDistance: this.calculateDistributionDistance(
        stats1.digitDistribution.frequencies,
        stats2.digitDistribution.frequencies
      ),
    };

    const angleDistDiff = {
      meanAngleDiff: this.calculateAngularDifference(
        stats1.angleDistribution.meanAngle,
        stats2.angleDistribution.meanAngle
      ),
      circularVarianceDiff: Math.abs(stats1.angleDistribution.circularVariance - stats2.angleDistribution.circularVariance),
    };

    return {
      pathDiff,
      digitDistDiff,
      angleDistDiff,
      overallSimilarity: this.calculateOverallSimilarity(
        pathDiff,
        digitDistDiff,
        angleDistDiff
      ),
    };
  }

  /**
   * Calculate distance between two probability distributions
   * @param {number[]} dist1 - First distribution
   * @param {number[]} dist2 - Second distribution
   * @returns {number} Earth Mover's Distance approximation
   */
  calculateDistributionDistance(dist1, dist2) {
    let distance = 0;
    for (let i = 0; i < dist1.length; i++) {
      distance += Math.abs(dist1[i] - dist2[i]);
    }
    return distance / 2; // Normalize to 0-1
  }

  /**
   * Calculate difference between two angles
   * @param {number} angle1 - First angle (0-360)
   * @param {number} angle2 - Second angle (0-360)
   * @returns {number} Smallest difference between angles (0-180)
   */
  calculateAngularDifference(angle1, angle2) {
    let diff = Math.abs(angle1 - angle2) % 360;
    // Get the smallest angle difference
    if (diff > 180) {
      diff = 360 - diff;
    }
    return diff;
  }

  /**
   * Calculate overall similarity score
   * @param {Object} pathDiff - Path statistics differences
   * @param {Object} digitDistDiff - Digit distribution differences
   * @param {Object} angleDistDiff - Angle distribution differences
   * @returns {number} Similarity score (0-1, higher is more similar)
   */
  calculateOverallSimilarity(pathDiff, digitDistDiff, angleDistDiff) {
    // Normalize each metric and combine
    const pathScore = 1 - Math.min(
      (pathDiff.lengthDiff / 1000 +
       pathDiff.maxDistanceDiff / 1000 +
       pathDiff.loopCountDiff / 100) / 3,
      1
    );

    const digitScore = 1 - Math.min(
      (digitDistDiff.entropyDiff / 0.5 +
       digitDistDiff.distributionDistance * 2) / 2,
      1
    );

    const angleScore = 1 - Math.min(
      (angleDistDiff.meanAngleDiff / 180 +
       angleDistDiff.circularVarianceDiff) / 2,
      1
    );

    return (pathScore * 0.3 + digitScore * 0.4 + angleScore * 0.3);
  }
}

/**
 * Create an analyzer instance
 * @param {Object} options - Analyzer options
 * @returns {Analyzer} Analyzer instance
 */
export function createAnalyzer(options = {}) {
  return new Analyzer(options);
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingAnalyzer = {
    Analyzer,
    createAnalyzer,
  };
}
