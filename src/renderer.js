/**
 * Canvas Rendering Engine
 * Renders pi-walking paths on HTML5 Canvas with animations and export capabilities
 */

// Mobile optimization imports
import { MobileUtils, MobilePerformanceOptimizer } from './mobile.js';
import { FadeOutEffect, ParticleTrailEffect, GlowEffect } from './animations.js';

/**
 * Check if we should use performance optimization
 * @param {number} pathLength - Length of path
 * @returns {boolean} True if optimization should be used
 */
function shouldUseOptimization(pathLength) {
  if (!MobileUtils.isMobile()) {return false;}
  return pathLength > 5000 || MobileUtils.getScreenCategory() === 'small';
}

/**
 * Renderer class for drawing pi-walking paths on canvas
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas - The canvas element to render on
   * @param {Object} options - Renderer options
   * @param {number} options.stepSize - Size of each step in pixels (default: 2)
   * @param {number} options.scale - Canvas scale factor (default: 1)
   * @param {string} options.lineColor - Color of the path (default: '#3498db')
   * @param {string} options.backgroundColor - Background color (default: '#ffffff')
   * @param {boolean} options.showStartPoint - Whether to show the starting point (default: true)
   * @param {number} options.lineWidth - Width of the path line (default: 1)
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = {
      stepSize: options.stepSize ?? 2,
      scale: options.scale ?? 1,
      lineColor: options.lineColor ?? '#3498db',
      backgroundColor: options.backgroundColor ?? '#ffffff',
      showStartPoint: options.showStartPoint ?? true,
      lineWidth: options.lineWidth ?? 1,
      ...options,
    };

    this.ctx = canvas.getContext('2d');
    this.path = [];
    this.isAnimating = false;
    this.animationId = null;
    this.animationFrame = 0;
    this.totalFrames = 0;
    this.currentStep = 0;

    // Zoom and pan state
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.baseScale = 1;
    this.baseOffsetX = 0;
    this.baseOffsetY = 0;

    // Gesture handling state
    this.touches = new Map();
    this.isPanning = false;
    this.isZooming = false;
    this.lastPanX = 0;
    this.lastPanY = 0;
    this.lastZoomDistance = 0;

    // Clip rect for panning boundaries
    this.clipRect = null;

    // Animation effects
    this.fadeOutEffect = new FadeOutEffect();
    this.particleTrailEffect = new ParticleTrailEffect();
    this.glowEffect = new GlowEffect();
    this.animationEffectsEnabled = {
      fadeOut: false,
      particleTrail: false,
      glow: false,
    };

    // Mobile optimization
    this.performanceOptimizer = new MobilePerformanceOptimizer({
      maxFPS: 60,
      minFPS: 25,
      largeDataThreshold: 5000,
      useApproximation: true,
    });

    this.resize();
    this._bindEvents();
  }

  /**
   * Bind event listeners for zoom and pan
   * @private
   */
  _bindEvents() {
    if (!this.canvas) {return;}

    // Mouse wheel zoom
    this.canvas.addEventListener('wheel', (e) => this._handleWheel(e), { passive: false });

    // Touch events for mobile
    this.canvas.addEventListener('touchstart', (e) => this._handleTouchStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', (e) => this._handleTouchMove(e), { passive: false });
    this.canvas.addEventListener('touchend', (e) => this._handleTouchEnd(e), { passive: false });
    this.canvas.addEventListener('touchcancel', (e) => this._handleTouchEnd(e), { passive: false });

    // Mouse events for pan (when using single touch or mouse)
    this.canvas.addEventListener('mousedown', (e) => this._handleMouseDown(e), { passive: false });
    this.canvas.addEventListener('mousemove', (e) => this._handleMouseMove(e), { passive: false });
    this.canvas.addEventListener('mouseup', (e) => this._handleMouseUp(e), { passive: false });
    this.canvas.addEventListener('mouseleave', (e) => this._handleMouseUp(e), { passive: false });
  }

  /**
   * Resize canvas to fit its container with device pixel ratio optimization
   */
  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) {return;}

    const clientWidth = parent.clientWidth;
    const clientHeight = parent.clientHeight;
    const pixelRatio = MobileUtils.getPixelRatio() || 1;

    // Set actual canvas size with pixel ratio for sharp rendering
    this.canvas.width = clientWidth * pixelRatio;
    this.canvas.height = clientHeight * pixelRatio;

    // Scale context to match pixel ratio
    this.ctx.scale(pixelRatio, pixelRatio);

    // Store for coordinate calculations
    this.canvas.style.width = clientWidth + 'px';
    this.canvas.style.height = clientHeight + 'px';
  }

  /**
   * Clear the canvas with background color
   */
  clear() {
    this.ctx.fillStyle = this.options.backgroundColor;
    this.ctx.fillRect(0, 0, this.canvas.width / (MobileUtils.getPixelRatio() || 1), this.canvas.height / (MobileUtils.getPixelRatio() || 1));
  }

  /**
   * Center the path on canvas
   * @param {Array} path - Path array to center
   * @returns {Object} Translation offset {x, y}
   */
  centerPath(path) {
    if (path.length === 0) {return { x: 0, y: 0 };}

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    for (const point of path) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }

    const pathWidth = maxX - minX || 1;
    const pathHeight = maxY - minY || 1;

    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    // Calculate scale to fit path in canvas with some padding
    const padding = 40;
    const availableWidth = this.canvas.width - padding * 2;
    const availableHeight = this.canvas.height - padding * 2;

    const scaleX = availableWidth / pathWidth;
    const scaleY = availableHeight / pathHeight;
    this.scale = Math.min(scaleX, scaleY, 10); // Max scale of 10

    // Calculate offset to center the path
    const offsetX = centerX - (minX + maxX) / 2 * this.scale;
    const offsetY = centerY - (minY + maxY) / 2 * this.scale;

    return { offsetX, offsetY, scale: this.scale };
  }

  /**
   * Convert path point to canvas coordinates
   * @param {Object} point - Path point {x, y}
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   * @returns {Object} Canvas coordinates {x, y}
   */
  toCanvasCoords(point, transform) {
    return {
      x: point.x * transform.scale + transform.offsetX,
      y: -point.y * transform.scale + transform.offsetY, // Flip Y axis
    };
  }

  /**
   * Draw a single path line
   * @param {Object} start - Start point {x, y, angle, digit}
   * @param {Object} end - End point {x, y, angle, digit}
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   * @param {Object} options - Drawing options
   */
  drawLine(start, end, transform, options = {}) {
    const startCanvas = this.toCanvasCoords(start, transform);
    const endCanvas = this.toCanvasCoords(end, transform);

    this.ctx.beginPath();
    this.ctx.moveTo(startCanvas.x, startCanvas.y);
    this.ctx.lineTo(endCanvas.x, endCanvas.y);

    this.ctx.strokeStyle = options.color || this.options.lineColor;
    this.ctx.lineWidth = (options.lineWidth || this.options.lineWidth) * this.scale;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    // Add slight glow effect
    if (this.scale > 2) {
      this.ctx.shadowColor = this.options.lineColor;
      this.ctx.shadowBlur = 2 * this.scale;
    } else {
      this.ctx.shadowBlur = 0;
    }

    this.ctx.stroke();
    this.ctx.shadowBlur = 0;
  }

  /**
   * Draw the starting point indicator
   * @param {Object} start - Start point {x, y}
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   * @param {string} color - Color of the start point
   */
  drawStartPoint(start, transform, color = '#2ecc71') {
    if (!this.options.showStartPoint) {return;}

    const coords = this.toCanvasCoords(start, transform);
    const radius = Math.max(3, 4 * this.scale);

    this.ctx.beginPath();
    this.ctx.arc(coords.x, coords.y, radius, 0, Math.PI * 2);
    this.ctx.fillStyle = color;
    this.ctx.fill();

    // Add label
    this.ctx.fillStyle = color;
    this.ctx.font = `${12 * this.scale}px sans-serif`;
    this.ctx.fillText('Start', coords.x + radius + 5, coords.y + 3);
  }

  /**
   * Draw the current position indicator
   * @param {Object} position - Current position {x, y}
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   * @param {string} color - Color of the current position
   */
  drawCurrentPosition(position, transform, color = '#e74c3c') {
    const coords = this.toCanvasCoords(position, transform);
    const radius = Math.max(4, 5 * this.scale);

    this.ctx.beginPath();
    this.ctx.arc(coords.x, coords.y, radius, 0, Math.PI * 2);
    this.ctx.fillStyle = color;
    this.ctx.fill();

    // Outer ring
    this.ctx.beginPath();
    this.ctx.arc(coords.x, coords.y, radius * 1.5, 0, Math.PI * 2);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
  }

  /**
   * Draw the path efficiently based on device capabilities
   * @param {Array} path - Path array [{x, y, angle, digit}, ...]
   * @param {Object} options - Drawing options
   * @param {string} options.color - Path color
   * @param {number} options.lineWidth - Line width
   * @param {string} options.backgroundColor - Background color
   */
  drawPath(path, options = {}) {
    if (!path || path.length < 2) {return;}

    // Performance measurement
    const perfStartTime = performance.now();

    this.path = path;

    // Update options if provided
    if (options.color) {this.options.lineColor = options.color;}
    if (options.backgroundColor) {this.options.backgroundColor = options.backgroundColor;}
    if (options.lineWidth) {this.options.lineWidth = options.lineWidth;}

    // Check if we should use optimization
    const useOptimization = shouldUseOptimization(path.length);

    // Clear canvas
    this.clear();

    // Center path on canvas
    const transform = this.centerPath(path);

    // Draw background
    this.ctx.fillStyle = this.options.backgroundColor;
    this.ctx.fillRect(0, 0, this.canvas.width / (MobileUtils.getPixelRatio() || 1), this.canvas.height / (MobileUtils.getPixelRatio() || 1));

    // Draw grid (subtle)
    this.drawGrid(transform);

    // Draw path
    this.ctx.globalAlpha = 1;

    // Use optimized rendering for mobile with long paths
    if (useOptimization) {
      this._drawPathOptimized(path, transform, options);
    } else {
      for (let i = 1; i < path.length; i++) {
        this.drawLine(path[i - 1], path[i], transform, options);
      }
    }

    // Draw start point
    this.drawStartPoint(path[0], transform);

    // Draw current position if animating
    if (this.isAnimating) {
      this.drawCurrentPosition(path[path.length - 1], transform);
    }

    // Record performance data
    const perfEndTime = performance.now();
    const renderTime = perfEndTime - perfStartTime;

    // Access performance stats if available
    if (window && window.performanceStats) {
      window.performanceStats.recordTime('rendering', renderTime);
      window.performanceStats.recordRenderingStats(
        this.canvas.width * this.canvas.height,
        path.length
      );
    }
  }

  /**
   * Draw a simple grid for background reference
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   */
  drawGrid(transform) {
    const gridSize = Math.max(50, 100 / this.scale);
    const color = '#e0e0e0';

    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 0.5;
    this.ctx.globalAlpha = 0.3;

    // Vertical lines
    const startX = Math.floor((0 - transform.offsetX) / (transform.scale * gridSize)) * gridSize;
    const endX = Math.floor((this.canvas.width / (MobileUtils.getPixelRatio() || 1) - transform.offsetX) / (transform.scale * gridSize)) * gridSize;

    for (let x = startX; x < endX; x += gridSize) {
      const canvasX = x * transform.scale + transform.offsetX;
      this.ctx.beginPath();
      this.ctx.moveTo(canvasX, 0);
      this.ctx.lineTo(canvasX, this.canvas.height / (MobileUtils.getPixelRatio() || 1));
      this.ctx.stroke();
    }

    // Horizontal lines
    const startY = Math.floor((0 - transform.offsetY) / (transform.scale * gridSize)) * gridSize;
    const endY = Math.floor((this.canvas.height / (MobileUtils.getPixelRatio() || 1) - transform.offsetY) / (transform.scale * gridSize)) * gridSize;

    for (let y = startY; y < endY; y += gridSize) {
      const canvasY = -y * transform.scale + transform.offsetY;
      this.ctx.beginPath();
      this.ctx.moveTo(0, canvasY);
      this.ctx.lineTo(this.canvas.width / (MobileUtils.getPixelRatio() || 1), canvasY);
      this.ctx.stroke();
    }

    this.ctx.globalAlpha = 1;
  }

  /**
   * Draw path with optimization for mobile devices
   * Uses simplified rendering for better performance
   * @param {Array} path - Path array
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   * @param {Object} options - Drawing options
   * @private
   */
  _drawPathOptimized(path, transform, options) {
    const pixelRatio = MobileUtils.getPixelRatio() || 1;
    const canvasWidth = this.canvas.width / pixelRatio;
    const canvasHeight = this.canvas.height / pixelRatio;

    this.ctx.beginPath();
    this.ctx.strokeStyle = options.color || this.options.lineColor;
    this.ctx.lineWidth = (options.lineWidth || this.options.lineWidth) * this.scale;

    let startX, startY, endX, endY;

    // Draw with batching for better performance
    const batchSize = 50; // Batch lines for fewer draw calls
    const batch = [];

    for (let i = 1; i < path.length; i++) {
      const startCanvas = this.toCanvasCoords(path[i - 1], transform);
      const endCanvas = this.toCanvasCoords(path[i], transform);

      batch.push(startCanvas, endCanvas);

      if (batch.length >= batchSize * 2) {
        this._drawBatch(batch, transform);
        batch.length = 0;
      }
    }

    if (batch.length > 0) {
      this._drawBatch(batch, transform);
    }

    // Reset shadow for optimization
    this.ctx.shadowBlur = 0;
  }

  /**
   * Draw a batch of lines efficiently
   * @param {Array} batch - Array of coordinate pairs
   * @param {Object} transform - Transform object
   * @private
   */
  _drawBatch(batch, transform) {
    if (batch.length < 4) {return;}

    this.ctx.beginPath();

    const start = batch[0];
    this.ctx.moveTo(start.x, start.y);

    for (let i = 2; i < batch.length; i += 2) {
      const end = batch[i];
      this.ctx.lineTo(end.x, end.y);
    }

    this.ctx.stroke();
  }

  /**
   * Animate the path drawing step by step with mobile optimizations and animation effects
   * @param {Array} path - Path array to animate
   * @param {Object} options - Animation options
   * @param {number} options.stepsPerFrame - Number of steps to draw per frame (default: 10)
   * @param {number} options.speed - Animation speed (1-10, default: 5)
   * @param {function} options.onFrame - Callback on each frame
   * @param {function} options.onComplete - Callback when animation completes
   * @param {Object} options.effects - Animation effects configuration
   */
  animatePath(path, options = {}) {
    if (!path || path.length < 2) {return;}

    this.path = path;
    this.isAnimating = true;
    this.animationFrame = 0;
    this.totalFrames = path.length;

    const stepsPerFrame = options.stepsPerFrame ?? 10;
    const speed = options.speed ?? 5;
    const delay = Math.max(10, 100 - speed * 8); // 10ms to 90ms
    const effects = options.effects || {};

    const transform = this.centerPath(path);

    // Initialize animation effects
    if (effects.fadeOut?.enabled) {
      this.fadeOutEffect.reset(effects.fadeOut);
    }
    if (effects.particleTrail?.enabled) {
      this.particleTrailEffect.reset(effects.particleTrail);
      this.particleTrailEffect.setPath(path);
    }
    if (effects.glow?.enabled) {
      this.glowEffect.reset(effects.glow);
    }

    // Store effect settings for use during animation
    this.currentEffects = {
      fadeOut: effects.fadeOut?.enabled || false,
      particleTrail: effects.particleTrail?.enabled || false,
      glow: effects.glow?.enabled || false,
    };

    // Check if we should use optimized rendering
    const useOptimization = shouldUseOptimization(path.length);

    // Adjust steps per frame for mobile
    const adjustedStepsPerFrame = useOptimization && MobileUtils.isMobile()
      ? Math.min(stepsPerFrame * 2, 30)
      : stepsPerFrame;

    const animate = () => {
      if (!this.isAnimating) {return;}

      const frameEnd = Math.min(
        this.animationFrame + adjustedStepsPerFrame,
        path.length
      );

      // Clear canvas
      this.ctx.fillStyle = this.options.backgroundColor;
      this.ctx.fillRect(0, 0, this.canvas.width / (MobileUtils.getPixelRatio() || 1), this.canvas.height / (MobileUtils.getPixelRatio() || 1));

      // Draw grid
      this.drawGrid(transform);

      // Update and draw fade-out trail
      if (this.currentEffects.fadeOut) {
        for (let i = this.animationFrame; i < frameEnd; i++) {
          this.fadeOutEffect.addPoint(path[i], this.options.lineColor);
        }
        this.fadeOutEffect.update();
        this.fadeOutEffect.draw(this.ctx, transform);
      }

      // Draw glow effect or normal path
      if (this.currentEffects.glow) {
        this.glowEffect.drawPath(this.ctx, path.slice(0, frameEnd), transform, {
          color: this.options.lineColor,
          lineWidth: 1,
        });
      } else if (useOptimization) {
        this._drawPathOptimized(path.slice(0, frameEnd), transform);
      } else {
        for (let i = 1; i < frameEnd; i++) {
          this.drawLine(path[i - 1], path[i], transform);
        }
      }

      // Draw particle trail
      if (this.currentEffects.particleTrail) {
        this.particleTrailEffect.update(frameEnd);
        this.particleTrailEffect.draw(this.ctx, transform);
      }

      // Draw start point
      this.drawStartPoint(path[0], transform);

      // Draw current position
      this.drawCurrentPosition(path[frameEnd - 1], transform);

      this.animationFrame = frameEnd;

      // Update stats callback
      if (options.onFrame) {
        options.onFrame({
          current: this.animationFrame,
          total: path.length,
          progress: this.animationFrame / path.length,
        });
      }

      // Check if complete
      if (this.animationFrame >= path.length) {
        this.isAnimating = false;
        if (options.onComplete) {
          options.onComplete();
        }
      } else {
        this.animationId = setTimeout(animate, delay);
      }
    };

    animate();
  }

  /**
   * Stop the current animation
   */
  stopAnimation() {
    this.isAnimating = false;
    if (this.animationId) {
      clearTimeout(this.animationId);
      this.animationId = null;
    }
  }

  /**
   * Reset renderer state
   */
  reset() {
    this.stopAnimation();
    this.path = [];
    this.clear();
  }

  /**
   * Export path as PNG image with mobile optimizations
   * @param {Array} path - Path array to export
   * @param {string} filename - Filename for the exported image
   * @param {Object} options - Export options {width, height}
   */
  exportToPNG(path, filename = 'pi-walking-path', options = {}) {
    if (!path || path.length < 2) {
      console.warn('Cannot export: path too short');
      return;
    }

    // Use optimized export for mobile with long paths
    const pixelRatio = MobileUtils.getPixelRatio() || 1;
    const useOptimization = shouldUseOptimization(path.length);

    const transform = this.centerPath(path);

    // Create a temporary canvas for high-quality export
    const exportCanvas = document.createElement('canvas');
    const exportWidth = options.width || this.canvas.width / pixelRatio;
    const exportHeight = options.height || this.canvas.height / pixelRatio;

    // For mobile, use lower DPI for faster export
    const exportDPI = MobileUtils.isMobile() ? 1 : (window.devicePixelRatio || 1);

    exportCanvas.width = exportWidth * exportDPI;
    exportCanvas.height = exportHeight * exportDPI;

    const exportCtx = exportCanvas.getContext('2d');
    exportCtx.scale(exportDPI, exportDPI);

    // Fill background
    exportCtx.fillStyle = this.options.backgroundColor;
    exportCtx.fillRect(0, 0, exportWidth, exportHeight);

    // Draw path with optimization if needed
    if (useOptimization) {
      this._exportOptimizedPath(exportCtx, path, transform, options);
    } else {
      for (let i = 1; i < path.length; i++) {
        const start = this.toCanvasCoords(path[i - 1], transform);
        const end = this.toCanvasCoords(path[i], transform);

        exportCtx.beginPath();
        exportCtx.moveTo(start.x, start.y);
        exportCtx.lineTo(end.x, end.y);
        exportCtx.strokeStyle = this.options.lineColor;
        exportCtx.lineWidth = this.options.lineWidth * this.scale;
        exportCtx.stroke();
      }

      // Draw start point
      if (this.options.showStartPoint) {
        const startCoords = this.toCanvasCoords(path[0], transform);
        const radius = Math.max(3, 4 * this.scale);

        exportCtx.beginPath();
        exportCtx.arc(startCoords.x, startCoords.y, radius, 0, Math.PI * 2);
        exportCtx.fillStyle = '#2ecc71';
        exportCtx.fill();
      }
    }

    // Trigger download
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }

  /**
   * Export optimized path for mobile performance
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Array} path - Path array
   * @param {Object} transform - Transform object
   * @param {Object} options - Export options
   * @private
   */
  _exportOptimizedPath(ctx, path, transform, options) {
    const stepSize = Math.max(1, Math.floor(path.length / 5000)); // Sample every Nth point

    ctx.beginPath();
    ctx.strokeStyle = this.options.lineColor;
    ctx.lineWidth = this.options.lineWidth * this.scale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw sampled path
    for (let i = stepSize; i < path.length; i += stepSize) {
      const start = this.toCanvasCoords(path[i - stepSize], transform);
      const end = this.toCanvasCoords(path[i], transform);
      ctx.lineTo(end.x, end.y);
    }

    ctx.stroke();

    // Draw start point
    if (this.options.showStartPoint) {
      const startCoords = this.toCanvasCoords(path[0], transform);
      const radius = Math.max(3, 4 * this.scale);

      ctx.beginPath();
      ctx.arc(startCoords.x, startCoords.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#2ecc71';
      ctx.fill();
    }
  }

  /**
   * Export path as SVG
   * @param {Array} path - Path array to export
   * @param {string} filename - Filename for the exported SVG
   * @param {Object} options - Export options {width, height}
   */
  exportToSVG(path, filename = 'pi-walking-path', options = {}) {
    if (!path || path.length < 2) {
      console.warn('Cannot export: path too short');
      return;
    }

    const transform = this.centerPath(path);

    // Calculate viewBox
    const points = path.map(p => this.toCanvasCoords(p, transform));
    const minX = Math.min(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxX = Math.max(...points.map(p => p.x));
    const maxY = Math.max(...points.map(p => p.y));

    const width = options.width || (maxX - minX + 20);
    const height = options.height || (maxY - minY + 20);
    const viewX = minX - 10;
    const viewY = minY - 10;

    // Build SVG path data
    let pathData = '';
    for (let i = 1; i < path.length; i++) {
      const start = this.toCanvasCoords(path[i - 1], transform);
      const end = this.toCanvasCoords(path[i], transform);
      pathData += `L ${end.x.toFixed(2)} ${end.y.toFixed(2)} `;
    }

    // Create SVG string
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg"
           width="${width}"
           height="${height}"
           viewBox="${viewX} ${viewY} ${width} ${height}">
        <rect x="${viewX}" y="${viewY}" width="${width}" height="${height}" fill="${this.options.backgroundColor}"/>
        <path d="M ${this.toCanvasCoords(path[0], transform).x.toFixed(2)} ${this.toCanvasCoords(path[0], transform).y.toFixed(2)} ${pathData}"
              fill="none"
              stroke="${this.options.lineColor}"
              stroke-width="${this.options.lineWidth * this.scale}"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-opacity="0.8"/>
        <circle cx="${this.toCanvasCoords(path[0], transform).x.toFixed(2)}" cy="${this.toCanvasCoords(path[0], transform).y.toFixed(2)}" r="${Math.max(3, 4 * this.scale)}" fill="#2ecc71"/>
      </svg>
    `.trim();

    // Trigger download
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const link = document.createElement('a');
    link.download = `${filename}.svg`;
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
  }

  /**
   * Get a snapshot of the current canvas as Data URL
   * @returns {string} Canvas data URL
   */
  getSnapshot() {
    return this.canvas.toDataURL('image/png');
  }

  /**
   * Draw multiple paths with different colors for comparison
   * @param {Array} paths - Array of path arrays
   * @param {Array} colors - Array of colors for each path
   */
  drawMultiplePaths(paths, colors) {
    if (!paths || paths.length === 0) {return;}

    this.clear();

    // Calculate combined bounds
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    for (const path of paths) {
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

    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    const padding = 40;
    const availableWidth = this.canvas.width - padding * 2;
    const availableHeight = this.canvas.height - padding * 2;

    const scale = Math.min(availableWidth / pathWidth, availableHeight / pathHeight, 10);

    const offsetX = centerX - (minX + maxX) / 2 * scale;
    const offsetY = centerY - (minY + maxY) / 2 * scale;

    const transform = { offsetX, offsetY, scale };

    // Draw grid
    this.drawGrid(transform);

    // Draw each path
    for (let i = 0; i < paths.length; i++) {
      const path = paths[i];
      if (!path || path.length < 2) {continue;}

      const color = colors?.[i] || this.options.lineColor;

      for (let j = 1; j < path.length; j++) {
        this.drawLine(
          path[j - 1],
          path[j],
          transform,
          { color, lineWidth: this.options.lineWidth }
        );
      }

      // Draw start point for each path
      if (this.options.showStartPoint) {
        const coords = this.toCanvasCoords(path[0], transform);
        const radius = Math.max(3, 4 * scale);

        this.ctx.beginPath();
        this.ctx.arc(coords.x, coords.y, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = color;
        this.ctx.fill();
      }
    }
  }

  // ==================== Zoom and Pan Methods ====================

  /**
   * Reset zoom and pan to default state
   */
  resetZoom() {
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.clipRect = null;
    this._redrawIfPathExists();
  }

  /**
   * Redraw path if it exists (for zoom/pan updates)
   * @private
   */
  _redrawIfPathExists() {
    if (this.path && this.path.length >= 2) {
      this.drawPath(this.path, {
        color: this.options.lineColor,
        backgroundColor: this.options.backgroundColor,
      });
    }
  }

  /**
   * Convert canvas coordinates to path coordinates
   * @param {Object} canvasPoint - Canvas coordinates {x, y}
   * @returns {Object} Path coordinates {x, y}
   */
  toPathCoords(canvasPoint) {
    return {
      x: (canvasPoint.x - this.offsetX) / this.scale,
      y: -(canvasPoint.y - this.offsetY) / this.scale,
    };
  }

  /**
   * Handle mouse wheel for zooming
   * @private
   */
  _handleWheel(e) {
    e.preventDefault();

    // Calculate zoom factor
    const zoomSensitivity = 0.001;
    const delta = -e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.001);
    const zoomFactor = Math.exp(-delta);

    // Limit zoom levels
    const newScale = Math.max(0.1, Math.min(this.scale * zoomFactor, 20));

    // Zoom towards mouse position
    const rect = this.canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Convert mouse position to path coordinates before zoom
    const beforeZoom = this.toPathCoords({ x: mouseX, y: mouseY });

    // Calculate new offset to keep mouse position fixed
    this.offsetX = mouseX - beforeZoom.x * newScale;
    this.offsetY = mouseY - beforeZoom.y * newScale;
    this.scale = newScale;

    this._redrawIfPathExists();
  }

  /**
   * Handle touch start for gesture detection
   * @private
   */
  _handleTouchStart(e) {
    e.preventDefault();
    this._resetGestureState();

    for (const touch of e.changedTouches) {
      this.touches.set(touch.identifier, {
        x: touch.clientX,
        y: touch.clientY,
      });
    }

    // If single touch, prepare for panning
    if (this.touches.size === 1) {
      const touch = Array.from(this.touches.values())[0];
      this.isPanning = true;
      this.lastPanX = touch.x;
      this.lastPanY = touch.y;
    }
  }

  /**
   * Handle touch move for gesture processing
   * @private
   */
  _handleTouchMove(e) {
    e.preventDefault();

    // Update touch positions
    for (const touch of e.changedTouches) {
      const storedTouch = this.touches.get(touch.identifier);
      if (storedTouch) {
        storedTouch.x = touch.clientX;
        storedTouch.y = touch.clientY;
      }
    }

    // Single finger pan
    if (this.touches.size === 1 && this.isPanning) {
      const touch = Array.from(this.touches.values())[0];
      const deltaX = touch.x - this.lastPanX;
      const deltaY = touch.y - this.lastPanY;

      this.offsetX += deltaX;
      this.offsetY += deltaY;
      this.lastPanX = touch.x;
      this.lastPanY = touch.y;

      this._redrawIfPathExists();
    }
    // Two finger zoom
    else if (this.touches.size === 2) {
      const touches = Array.from(this.touches.values());
      const currentDistance = Math.hypot(
        touches[1].x - touches[0].x,
        touches[1].y - touches[0].y
      );

      if (this.lastZoomDistance > 0) {
        const zoomFactor = currentDistance / this.lastZoomDistance;
        const newScale = Math.max(0.1, Math.min(this.scale * zoomFactor, 20));

        // Calculate zoom center (midpoint between fingers)
        const centerX = (touches[0].x + touches[1].x) / 2;
        const centerY = (touches[0].y + touches[1].y) / 2;

        // Convert center to path coordinates before zoom
        const beforeZoom = this.toPathCoords({ x: centerX, y: centerY });

        // Calculate new offset
        this.offsetX = centerX - beforeZoom.x * newScale;
        this.offsetY = centerY - beforeZoom.y * newScale;
        this.scale = newScale;

        this._redrawIfPathExists();
      }

      this.lastZoomDistance = currentDistance;
    }
  }

  /**
   * Handle touch end for gesture cleanup
   * @private
   */
  _handleTouchEnd(e) {
    e.preventDefault();

    for (const touch of e.changedTouches) {
      this.touches.delete(touch.identifier);
    }

    if (this.touches.size === 0) {
      this._resetGestureState();
    } else if (this.touches.size === 1) {
      // Resume panning if single touch remains
      const touch = Array.from(this.touches.values())[0];
      this.isPanning = true;
      this.lastPanX = touch.x;
      this.lastPanY = touch.y;
    }
  }

  /**
   * Reset gesture state
   * @private
   */
  _resetGestureState() {
    this.isPanning = false;
    this.isZooming = false;
    this.lastPanX = 0;
    this.lastPanY = 0;
    this.lastZoomDistance = 0;
    this.touches.clear();
  }

  // ==================== Mouse Events for Pan Support ====================

  /**
   * Handle mouse down for panning with mouse
   * @private
   */
  _handleMouseDown(e) {
    e.preventDefault();
    this.isPanning = true;
    this.lastPanX = e.clientX;
    this.lastPanY = e.clientY;
    this.canvas.style.cursor = 'grabbing';
  }

  /**
   * Handle mouse move for panning
   * @private
   */
  _handleMouseMove(e) {
    if (!this.isPanning) {return;}

    const deltaX = e.clientX - this.lastPanX;
    const deltaY = e.clientY - this.lastPanY;

    this.offsetX += deltaX;
    this.offsetY += deltaY;
    this.lastPanX = e.clientX;
    this.lastPanY = e.clientY;

    this._redrawIfPathExists();
  }

  /**
   * Handle mouse up for panning
   * @private
   */
  _handleMouseUp(e) {
    this.isPanning = false;
    this.canvas.style.cursor = '';
  }
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingRenderer = {
    Renderer,
  };
}
