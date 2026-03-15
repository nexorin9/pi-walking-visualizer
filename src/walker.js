/**
 * Path Calculator (Walker)
 * Computes path coordinates based on mapping algorithms and constant digits
 */

/**
 * Walker class for computing pi-walking paths
 * Each digit in the constant determines a turn angle, and the walker moves forward
 */
export class Walker {
  /**
   * @param {Object} options - Walker configuration
   * @param {Mapper} options.mapper - The mapping algorithm to use
   * @param {string[]} options.digits - Array of digit characters from a constant
   * @param {Object} options.startPosition - Starting position {x, y}
   * @param {number} options.startAngle - Starting angle in degrees
   * @param {number} options.stepSize - Distance to move forward each step
   */
  constructor(options = {}) {
    this.mapper = options.mapper;
    this.digits = options.digits || [];
    this.startPosition = options.startPosition || { x: 0, y: 0 };
    this.startAngle = options.startAngle ?? 0;
    this.stepSize = options.stepSize ?? 1;

    // Path state
    this.path = [];
    this.currentIndex = 0;
    this.currentAngle = this.startAngle;
    this.position = { ...this.startPosition };

    // Initialize path with starting position
    this.reset();
  }

  /**
   * Reset walker to initial state
   */
  reset() {
    this.path = [];
    this.currentIndex = 0;
    this.currentAngle = this.startAngle;
    this.position = { ...this.startPosition };

    // Add starting point to path
    this.path.push({
      x: this.position.x,
      y: this.position.y,
      angle: this.currentAngle,
      digit: null,
      step: 0
    });
  }

  /**
   * Calculate the new position based on current position, angle, and step size
   * @param {number} angle - Angle in degrees
   * @param {Object} position - Current {x, y}
   * @returns {Object} New position {x, y}
   */
  calculateNextPosition(angle, position) {
    // Convert degrees to radians (negative for proper rotation direction)
    const radians = -angle * (Math.PI / 180);

    return {
      x: position.x + this.stepSize * Math.cos(radians),
      y: position.y + this.stepSize * Math.sin(radians)
    };
  }

  /**
   * Walk a specified number of steps
   * @param {number} steps - Number of steps to walk
   * @returns {Array} Array of path points [{x, y, angle, digit}, ...]
   */
  walk(steps) {
    const result = [];
    const stepsToTake = Math.min(steps, this.digits.length - this.currentIndex);

    for (let i = 0; i < stepsToTake; i++) {
      const digit = parseInt(this.digits[this.currentIndex + i], 10);
      const angle = this.mapper.map(digit, this.currentAngle);

      // Update position
      this.position = this.calculateNextPosition(angle, this.position);
      this.currentAngle = angle;

      // Add point to path
      const point = {
        x: this.position.x,
        y: this.position.y,
        angle: angle,
        digit: digit,
        step: this.currentIndex + i + 1
      };

      this.path.push(point);
      result.push(point);
    }

    this.currentIndex += stepsToTake;
    return result;
  }

  /**
   * Walk one step at a time
   * @returns {Object|null} The new path point, or null if no more digits
   */
  step() {
    if (this.currentIndex >= this.digits.length) {
      return null;
    }

    const digit = parseInt(this.digits[this.currentIndex], 10);
    const angle = this.mapper.map(digit, this.currentAngle);

    // Update position
    this.position = this.calculateNextPosition(angle, this.position);
    this.currentAngle = angle;

    // Add point to path
    const point = {
      x: this.position.x,
      y: this.position.y,
      angle: angle,
      digit: digit,
      step: this.currentIndex + 1
    };

    this.path.push(point);
    this.currentIndex++;

    return point;
  }

  /**
   * Continue walking from where we left off
   * @param {number} steps - Number of additional steps
   * @returns {Array} Array of newly added path points
   */
  continue(steps) {
    return this.walk(steps);
  }

  /**
   * Get the complete pathso far
   * @returns {Array} Full path array
   */
  getPath() {
    return [...this.path];
  }

  /**
   * Get path within a specific range
   * @param {number} start - Start index (inclusive)
   * @param {number} end - End index (exclusive)
   * @returns {Array} Sub-path array
   */
  getPathRange(start = 0, end = this.path.length) {
    return this.path.slice(start, end);
  }

  /**
   * Get current position
   * @returns {Object} Current position {x, y}
   */
  getPosition() {
    return { ...this.position };
  }

  /**
   * Get current angle
   * @returns {number} Current angle in degrees
   */
  getAngle() {
    return this.currentAngle;
  }

  /**
   * Get distance from starting position (Euclidean)
   * @returns {number} Distance from origin
   */
  getDistanceFromOrigin() {
    return Math.sqrt(
      this.position.x * this.position.x +
      this.position.y * this.position.y
    );
  }

  /**
   * Get total path length (sum of all step distances)
   * @returns {number} Total path length
   */
  getPathLength() {
    if (this.path.length < 2) {return 0;}

    let total = 0;
    for (let i = 1; i < this.path.length; i++) {
      const prev = this.path[i - 1];
      const curr = this.path[i];
      total += Math.sqrt(
        (curr.x - prev.x) ** 2 +
        (curr.y - prev.y) ** 2
      );
    }
    return total;
  }

  /**
   * Get bounds of the path (min/max x and y)
   * @returns {Object} Bounds {minX, minY, maxX, maxY}
   */
  getBounds() {
    if (this.path.length === 0) {
      return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const point of this.path) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }

    return { minX, minY, maxX, maxY };
  }

  /**
   * Get last N points of the path
   * @param {number} n - Number of points to get
   * @returns {Array} Last N path points
   */
  getLastPoints(n) {
    return this.path.slice(-n);
  }

  /**
   * Check if walking is complete
   * @returns {boolean} True if all digits have been walked
   */
  isComplete() {
    return this.currentIndex >= this.digits.length;
  }

  /**
   * Get remaining steps available
   * @returns {number} Number of remaining steps
   */
  getRemainingSteps() {
    return this.digits.length - this.currentIndex;
  }

  /**
   * Set new digits and reset
   * @param {string[]} digits - New array of digit characters
   */
  setDigits(digits) {
    this.digits = digits || [];
    this.reset();
  }

  /**
   * Set new mapper and reset
   * @param {Mapper} mapper - New mapper instance
   */
  setMapper(mapper) {
    this.mapper = mapper;
    this.reset();
  }

  /**
   * Compute path without updating internal state
   * Useful for previewing paths
   * @param {Array} digits - Array of digit characters
   * @param {Object} options - Walking options
   * @returns {Array} Computed path
   */
  static previewPath(digits, options = {}) {
    const mapper = options.mapper;
    const startPosition = options.startPosition || { x: 0, y: 0 };
    const startAngle = options.startAngle ?? 0;
    const stepSize = options.stepSize ?? 1;

    const path = [{ x: startPosition.x, y: startPosition.y, angle: startAngle, digit: null, step: 0 }];
    let position = { ...startPosition };
    let angle = startAngle;

    for (let i = 0; i < digits.length; i++) {
      const digit = parseInt(digits[i], 10);
      const nextAngle = mapper.map(digit, angle);

      // Calculate new position
      const radians = -nextAngle * (Math.PI / 180);
      position = {
        x: position.x + stepSize * Math.cos(radians),
        y: position.y + stepSize * Math.sin(radians)
      };

      angle = nextAngle;

      path.push({
        x: position.x,
        y: position.y,
        angle: angle,
        digit: digit,
        step: i + 1
      });
    }

    return path;
  }
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingWalker = {
    Walker
  };
}
