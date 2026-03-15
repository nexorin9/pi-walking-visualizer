/**
 * Path Comparison Module
 * Enables side-by-side comparison of paths from different constants
 */

import { Walker } from './walker.js';
import { Renderer } from './renderer.js';

/**
 * Comparison View Mode
 * @typedef {'single' | 'side-by-side' | 'overlay'} ComparisonMode
 */

/**
 * Path Comparison Result
 * @typedef {Object} ComparisonResult
 * @property {Array} path1 - First path array
 * @property {Array} path2 - Second path array
 * @property {Object} stats - Comparison statistics
 * @property {number} stats.distanceDiff - Average distance difference
 * @property {number} stats.lengthDiff - Length difference
 * @property {number} stats.endPointDistance - Distance between end points
 */

/**
 * Comparer class for comparing multiple paths
 */
export class Comparer {
  /**
   * @param {Object} options - Comparer configuration
   * @param {Renderer} options.renderer - Renderer instance
   * @param {Array} options.constants - Available constants list
   */
  constructor(options = {}) {
    this.renderer = options.renderer;
    this.constants = options.constants || ['pi', 'e', 'sqrt2', 'phi'];

    // State
    this.mode = 'single'; // 'single', 'side-by-side', 'overlay'
    this.paths = {};
    this.activeComparisons = [];
    this.settings = {
      syncView: false,
      sharedMapper: true,
      sharedSteps: true,
    };
  }

  /**
   * Set comparison mode
   * @param {'single' | 'side-by-side' | 'overlay'} mode - Comparison mode
   */
  setMode(mode) {
    this.mode = mode;
  }

  /**
   * Configure comparison settings
   * @param {Object} settings - Comparison settings
   * @param {boolean} settings.syncView - Sync view between comparison panels
   * @param {boolean} settings.sharedMapper - Use same mapper for all comparisons
   * @param {boolean} settings.sharedSteps - Use same step count for all comparisons
   */
  configure(settings) {
    this.settings = { ...this.settings, ...settings };
  }

  /**
   * Generate path for a constant
   * @param {string} constantName - Constant name (pi, e, sqrt2, phi)
   * @param {number} steps - Number of steps
   * @param {Object} mapper - Mapper instance
   * @param {string[]} digits - Optional pre-generated digits
   * @returns {Array} Generated path
   */
  generatePath(constantName, steps, mapper, digits = null) {
    if (!digits) {
      // This would load from constants module in real usage
      // For now, return placeholder
      return [];
    }

    const walker = new Walker({
      mapper,
      digits,
      startPosition: { x: 0, y: 0 },
      startAngle: 0,
      stepSize: 10,
    });

    return walker.walk(steps);
  }

  /**
   * Add a path to comparison
   * @param {string} id - Unique identifier for this path
   * @param {Array} path - Path array
   * @param {string} constantName - Name of the constant
   * @param {string} mapperType - Type of mapper used
   */
  addPath(id, path, constantName, mapperType) {
    this.paths[id] = {
      path,
      constantName,
      mapperType,
      timestamp: Date.now(),
    };
    this.activeComparisons.push(id);
  }

  /**
   * Remove a path from comparison
   * @param {string} id - Path ID to remove
   */
  removePath(id) {
    delete this.paths[id];
    this.activeComparisons = this.activeComparisons.filter(storeId => storeId !== id);
  }

  /**
   * Clear all comparison paths
   */
  clearPaths() {
    this.paths = {};
    this.activeComparisons = [];
  }

  /**
   * Get active comparison paths
   * @returns {Array} Array of { id, path, constantName, mapperType }
   */
  getActivePaths() {
    return this.activeComparisons
      .map(id => ({ id, ...this.paths[id] }))
      .filter(item => item.path);
  }

  /**
   * Render comparison view
   * @param {Object} options - Rendering options
   * @param {string} options.mode - View mode: 'single', 'side-by-side', 'overlay'
   * @param {Array} options.paths - Paths to render
   * @param {Array} options.colors - Colors for each path
   * @param {Object} options.transforms - View transforms for synced viewing
   */
  renderComparison(options = {}) {
    const mode = options.mode || this.mode;
    const paths = options.paths || this.getActivePaths();
    const colors = options.colors || this.getDefaultColors(paths.length);

    if (paths.length === 0) {return;}

    if (mode === 'single' || paths.length === 1) {
      // Single path view
      this.renderer.drawPath(paths[0].path, { color: colors[0] });
      return;
    }

    if (mode === 'overlay') {
      // Overlay multiple paths on same canvas
      this._renderOverlay(paths, colors);
    } else {
      // Side-by-side view
      this._renderSideBySide(paths, colors);
    }
  }

  /**
   * Render paths in overlay mode (all on same canvas)
   * @param {Array} paths - Paths to render
   * @param {Array} colors - Colors for each path
   */
  _renderOverlay(paths, colors) {
    const canvas = this.renderer.canvas;

    // Clear canvas
    this.renderer.clear();

    // Calculate combined bounds for all paths
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    for (const { path } of paths) {
      if (!path || path.length === 0) {continue;}
      for (const point of path) {
        minX = Math.min(minX, point.x);
        minY = Math.min(minY, point.y);
        maxX = Math.max(maxX, point.x);
        maxY = Math.max(maxY, point.y);
      }
    }

    const pathWidth = maxX - minX || 1;
    const pathHeight = maxY - minY || 1;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    const padding = 40;
    const availableWidth = canvas.width - padding * 2;
    const availableHeight = canvas.height - padding * 2;

    const scale = Math.min(availableWidth / pathWidth, availableHeight / pathHeight, 10);

    const offsetX = centerX - (minX + maxX) / 2 * scale;
    const offsetY = centerY - (minY + maxY) / 2 * scale;

    const transform = { offsetX, offsetY, scale };

    // Draw grid
    this.renderer.drawGrid(transform);

    // Draw each path with partial transparency for overlay effect
    paths.forEach((item, index) => {
      const path = item.path;
      if (!path || path.length < 2) {return;}

      const color = colors[index % colors.length];

      // Adjust alpha for overlay effect
      const baseColor = this._parseColor(color);
      const rgba = `rgba(${baseColor.r}, ${baseColor.g}, ${baseColor.b}, ${0.5 + 0.3 * (index / paths.length)})`;

      for (let i = 1; i < path.length; i++) {
        this.renderer.drawLine(
          path[i - 1],
          path[i],
          transform,
          { color: rgba, lineWidth: this.renderer.options.lineWidth }
        );
      }

      // Draw start point
      if (this.renderer.options.showStartPoint) {
        const coords = this.renderer.toCanvasCoords(path[0], transform);
        const radius = Math.max(3, 4 * scale);

        this.renderer.ctx.beginPath();
        this.renderer.ctx.arc(coords.x, coords.y, radius, 0, Math.PI * 2);
        this.renderer.ctx.fillStyle = color;
        this.renderer.ctx.fill();
      }
    });
  }

  /**
   * Render paths in side-by-side mode (split canvas)
   * @param {Array} paths - Paths to render
   * @param {Array} colors - Colors for each path
   */
  _renderSideBySide(paths, colors) {
    const canvas = this.renderer.canvas;
    const ctx = this.renderer.ctx;
    const numPaths = paths.length;

    if (numPaths === 0) {return;}

    // Clear canvas
    this.renderer.clear();

    // Calculate canvas width per view
    const viewWidth = Math.floor(canvas.width / numPaths);
    const padding = 20;
    const availableWidth = viewWidth - padding * 2;

    paths.forEach((item, index) => {
      const path = item.path;
      if (!path || path.length < 2) {return;}

      // Calculate bounds for this specific path
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

      for (const point of path) {
        minX = Math.min(minX, point.x);
        minY = Math.min(minY, point.y);
        maxX = Math.max(maxX, point.x);
        maxY = Math.max(maxY, point.y);
      }

      const pathWidth = maxX - minX || 1;
      const pathHeight = maxY - minY || 1;

      const centerY = canvas.height / 2;
      const availableHeight = canvas.height - padding * 2;

      const scale = Math.min(availableWidth / pathWidth, availableHeight / pathHeight, 10);

      const offsetX = padding + viewWidth * index + (viewWidth - pathWidth * scale) / 2;
      const offsetY = centerY - (minY + maxY) / 2 * scale;

      const transform = { offsetX, offsetY, scale };

      // Save context for this view
      ctx.save();

      // Create clipping region for this view
      ctx.beginPath();
      ctx.rect(viewWidth * index, 0, viewWidth, canvas.height);
      ctx.clip();

      // Draw grid
      this.renderer.drawGrid(transform);

      // Draw path
      const color = colors[index % colors.length];
      for (let i = 1; i < path.length; i++) {
        this.renderer.drawLine(
          path[i - 1],
          path[i],
          transform,
          { color, lineWidth: this.renderer.options.lineWidth }
        );
      }

      // Draw start point
      if (this.renderer.options.showStartPoint) {
        const coords = this.renderer.toCanvasCoords(path[0], transform);
        const radius = Math.max(3, 4 * scale);

        ctx.beginPath();
        ctx.arc(coords.x, coords.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      // Draw label
      ctx.fillStyle = '#333';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      const labelY = canvas.height - 10;
      ctx.fillText(`${item.constantName || 'Path'} (${item.mapperType || 'unknown'})`, viewWidth * index + viewWidth / 2, labelY);

      // Restore context
      ctx.restore();
    });
  }

  /**
   * Get default colors for paths
   * @param {number} count - Number of colors needed
   * @returns {Array} Array of color strings
   */
  getDefaultColors(count) {
    const baseColors = [
      '#3498db', // Blue
      '#e74c3c', // Red
      '#2ecc71', // Green
      '#9b59b6', // Purple
      '#f39c12', // Orange
      '#1abc9c', // Teal
      '#34495e', // Navy
      '#e91e63', // Pink
      '#00bcd4', // Cyan
      '#ff5722', // Deep Orange
    ];

    const colors = [];
    for (let i = 0; i < count; i++) {
      colors.push(baseColors[i % baseColors.length]);
    }
    return colors;
  }

  /**
   * Parse color string to RGB
   * @param {string} color - Color string (hex or named)
   * @returns {Object} {r, g, b}
   */
  _parseColor(color) {
    // Simple hex parser
    const hex = color.replace('#', '');
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      return { r, g, b };
    }
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return { r, g, b };
  }

  /**
   * Calculate comparison statistics between two paths
   * @param {Array} path1 - First path
   * @param {Array} path2 - Second path
   * @returns {Object} Comparison statistics
   */
  calculateComparisonStats(path1, path2) {
    if (!path1 || !path2 || path1.length === 0 || path2.length === 0) {
      return {
        distanceDiff: 0,
        lengthDiff: 0,
        endPointDistance: 0,
        correlation: 0,
      };
    }

    // Length difference
    const lengthDiff = Math.abs(path1.length - path2.length);

    // End point distance
    const end1 = path1[path1.length - 1];
    const end2 = path2[path2.length - 1];
    const endPointDistance = Math.sqrt(
      Math.pow(end2.x - end1.x, 2) + Math.pow(end2.y - end1.y, 2)
    );

    // Average distance between corresponding points
    const minLen = Math.min(path1.length, path2.length);
    let totalDistance = 0;
    for (let i = 0; i < minLen; i++) {
      totalDistance += Math.sqrt(
        Math.pow(path2[i].x - path1[i].x, 2) + Math.pow(path2[i].y - path1[i].y, 2)
      );
    }
    const distanceDiff = minLen > 0 ? totalDistance / minLen : 0;

    // Simple correlation (based on distance from origin)
    let sum1 = 0, sum2 = 0, sum1Sq = 0, sum2Sq = 0, sumProd = 0;
    for (let i = 0; i < minLen; i++) {
      const d1 = Math.sqrt(path1[i].x ** 2 + path1[i].y ** 2);
      const d2 = Math.sqrt(path2[i].x ** 2 + path2[i].y ** 2);
      sum1 += d1;
      sum2 += d2;
      sum1Sq += d1 * d1;
      sum2Sq += d2 * d2;
      sumProd += d1 * d2;
    }

    let correlation = 0;
    if (minLen > 1) {
      const n = minLen;
      const num = n * sumProd - sum1 * sum2;
      const denom = Math.sqrt((n * sum1Sq - sum1 * sum1) * (n * sum2Sq - sum2 * sum2));
      if (denom > 0) {
        correlation = num / denom;
      }
    }

    return {
      distanceDiff,
      lengthDiff,
      endPointDistance,
      correlation,
    };
  }

  /**
   * Sync view between comparison panels
   * @param {Object} transform - Current view transform {offsetX, offsetY, scale}
   */
  syncView(transform) {
    if (!this.settings.syncView || this.activeComparisons.length <= 1) {return;}

    // This would update other views to match current transform
    // Implementation depends on specific view setup
  }
}

/**
 * Create a comparer instance
 * @param {Renderer} renderer - Renderer instance
 * @returns {Comparer} Comparer instance
 */
export function createComparer(renderer) {
  return new Comparer({ renderer });
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingComparer = {
    Comparer,
    createComparer,
  };
}
