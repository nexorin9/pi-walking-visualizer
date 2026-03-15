/**
 * Mobile Optimization Module
 * Handles touch interactions, performance optimizations, and mobile-specific features
 */

/**
 * Mobile detection utility
 */
export const MobileUtils = {
  /**
   * Check if the device is mobile
   * @returns {boolean} True if mobile device
   */
  isMobile: function() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  },

  /**
   * Check if the device has touch support
   * @returns {boolean} True if touch is supported
   */
  hasTouch: function() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  },

  /**
   * Get device pixel ratio (for high-DPI displays)
   * @returns {number} Device pixel ratio
   */
  getPixelRatio: function() {
    return window.devicePixelRatio || 1;
  },

  /**
   * Check if running in landscape mode
   * @returns {boolean} True if landscape
   */
  isLandscape: function() {
    return window.innerWidth > window.innerHeight;
  },

  /**
   * Get screen width category
   * @returns {'small'|'medium'|'large'} Screen size category
   */
  getScreenCategory: function() {
    const width = window.innerWidth;
    if (width < 480) {
      return 'small';
    }
    if (width < 768) {
      return 'medium';
    }
    return 'large';
  },

  /**
   * Get current orientation
   * @returns {'portrait'|'landscape'} Orientation
   */
  getOrientation: function() {
    return this.isLandscape() ? 'landscape' : 'portrait';
  },

  /**
   * Get maximum touch points supported
   * @returns {number} Maximum touch points
   */
  getMaxTouchPoints: function() {
    return navigator.maxTouchPoints || 0;
  }
};

/**
 * Touch gesture handler for canvas
 */
export class TouchGestureHandler {
  /**
   * @param {HTMLCanvasElement} canvas - Canvas element to handle gestures on
   * @param {Object} options - Gesture options
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = {
      onPan: options.onPan || null,
      onScale: options.onScale || null,
      onPinch: options.onPinch || null,
      ...options,
    };

    this.touches = new Map();
    this.isPanning = false;
    this.isZooming = false;
    this.lastPanX = 0;
    this.lastPanY = 0;
    this.lastZoomDistance = 0;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this._bindEvents();
  }

  /**
   * Bind touch and mouse events
   * @private
   */
  _bindEvents() {
    if (!this.canvas) {return;}

    // Touch events
    this.canvas.addEventListener('touchstart', (e) => this._handleTouchStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', (e) => this._handleTouchMove(e), { passive: false });
    this.canvas.addEventListener('touchend', (e) => this._handleTouchEnd(e), { passive: false });
    this.canvas.addEventListener('touchcancel', (e) => this._handleTouchEnd(e), { passive: false });

    // Mouse events (for drag on desktop)
    this.canvas.addEventListener('mousedown', (e) => this._handleMouseDown(e), { passive: false });
    this.canvas.addEventListener('mousemove', (e) => this._handleMouseMove(e), { passive: false });
    this.canvas.addEventListener('mouseup', (e) => this._handleMouseUp(e), { passive: false });
    this.canvas.addEventListener('mouseleave', (e) => this._handleMouseUp(e), { passive: false });

    // Wheel zoom
    this.canvas.addEventListener('wheel', (e) => this._handleWheel(e), { passive: false });
  }

  /**
   * Reset gesture state
   */
  reset() {
    this.touches.clear();
    this.isPanning = false;
    this.isZooming = false;
    this.lastPanX = 0;
    this.lastPanY = 0;
    this.lastZoomDistance = 0;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  /**
   * Handle touch start for gesture detection
   * @private
   */
  _handleTouchStart(e) {
    e.preventDefault();
    this.reset();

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

      if (this.options.onPan) {
        this.options.onPan({ deltaX, deltaY, offsetX: this.offsetX, offsetY: this.offsetY });
      }
    }
    // Two finger zoom (pinch)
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

        if (this.options.onPinch) {
          this.options.onPinch({
            scale: newScale,
            centerX,
            centerY,
            zoomFactor,
          });
        }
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
      this.reset();
    } else if (this.touches.size === 1) {
      // Resume panning if single touch remains
      const touch = Array.from(this.touches.values())[0];
      this.isPanning = true;
      this.lastPanX = touch.x;
      this.lastPanY = touch.y;
    }
  }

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

    if (this.options.onPan) {
      this.options.onPan({ deltaX, deltaY, offsetX: this.offsetX, offsetY: this.offsetY });
    }
  }

  /**
   * Handle mouse up for panning
   * @private
   */
  _handleMouseUp(e) {
    this.isPanning = false;
    this.canvas.style.cursor = '';
  }

  /**
   * Handle mouse wheel for zooming
   * @private
   */
  _handleWheel(e) {
    e.preventDefault();

    const zoomSensitivity = 0.001;
    const delta = -e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.001);
    const zoomFactor = Math.exp(-delta);

    const newScale = Math.max(0.1, Math.min(this.scale * zoomFactor, 20));

    // Zoom towards mouse position
    const rect = this.canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (this.options.onScale) {
      this.options.onScale({
        scale: newScale,
        centerX: mouseX,
        centerY: mouseY,
        zoomFactor,
      });
    }
  }
}

/**
 * Performance optimizer for mobile
 */
export class MobilePerformanceOptimizer {
  /**
   * @param {Object} options - Optimization options
   */
  constructor(options = {}) {
    this.options = {
      maxFPS: options.maxFPS || 60,
      minFPS: options.minFPS || 30,
     largeDataThreshold: options.largeDataThreshold || 1000,
      useApproximation: options.useApproximation || true,
      ...options,
    };

    this.lastFrameTime = 0;
    this.frames = 0;
    this.lastFpsUpdate = 0;
    this.currentFPS = 60;
    this.degradedMode = false;

    // Performance monitoring
    this.metrics = {
      framesRendered: 0,
      totalRenderTime: 0,
      framesDropped: 0,
      degradationCount: 0,
    };
  }

  /**
   * Monitor frame rate
   * @param {number} timestamp - Performance timestamp
   * @returns {boolean} True if frame should be rendered
   */
  shouldRender(timestamp = performance.now()) {
    const deltaTime = timestamp - this.lastFrameTime;
    const minFrameTime = 1000 / this.options.maxFPS;

    if (deltaTime < minFrameTime) {
      this.metrics.framesDropped++;
      return false;
    }

    this.lastFrameTime = timestamp;
    this.frames++;

    // Update FPS every second
    if (timestamp - this.lastFpsUpdate >= 1000) {
      this.currentFPS = this.frames;
      this.frames = 0;
      this.lastFpsUpdate = timestamp;

      // Check if we need to degrade mode
      if (this.currentFPS < this.options.minFPS && !this.degradedMode) {
        this.degradedMode = true;
        this.metrics.degradationCount++;
        console.log('MobilePerformanceOptimizer: Entering degraded mode (FPS:', this.currentFPS, ')');
      } else if (this.currentFPS >= this.options.minFPS && this.degradedMode) {
        this.degradedMode = false;
        console.log('MobilePerformanceOptimizer: Exiting degraded mode (FPS:', this.currentFPS, ')');
      }
    }

    return true;
  }

  /**
   * Measure render time
   * @param {function} fn - Render function to measure
   * @returns {number} Render time in ms
   */
  measureRenderTime(fn) {
    const start = performance.now();
    const result = fn();
    const end = performance.now();
    const renderTime = end - start;

    this.metrics.framesRendered++;
    this.metrics.totalRenderTime += renderTime;

    return renderTime;
  }

  /**
   * Check if we should use fast but approximate rendering
   * @param {number} pathLength - Length of path to render
   * @returns {boolean} True if approximation should be used
   */
  shouldUseApproximation(pathLength) {
    if (!this.options.useApproximation) {return false;}
    return pathLength > this.options.largeDataThreshold && this.degradedMode;
  }

  /**
   * Get statistics
   * @returns {Object} Performance statistics
   */
  getStats() {
    const avgRenderTime = this.metrics.framesRendered > 0
      ? this.metrics.totalRenderTime / this.metrics.framesRendered
      : 0;

    return {
      currentFPS: this.currentFPS,
      degradedMode: this.degradedMode,
      framesRendered: this.metrics.framesRendered,
      framesDropped: this.metrics.framesDropped,
      avgRenderTime: avgRenderTime.toFixed(2) + 'ms',
      degradationCount: this.metrics.degradationCount,
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.lastFrameTime = 0;
    this.frames = 0;
    this.lastFpsUpdate = 0;
    this.currentFPS = 60;
    this.degradedMode = false;
    this.metrics = {
      framesRendered: 0,
      totalRenderTime: 0,
      framesDropped: 0,
      degradationCount: 0,
    };
  }
}

/**
 * Mobile UI optimizations
 */
export class MobileUIOptimizations {
  /**
   * @param {Object} options - UI optimization options
   */
  constructor(options = {}) {
    this.options = {
      autoHideControls: options.autoHideControls !== false,
      hideDelay: options.hideDelay || 3000,
      ...options,
    };

    this.controlsElement = null;
    this.hideTimer = null;
    this.controlsVisible = true;

    if (this.options.autoHideControls) {
      this._setupAutoHide();
    }
  }

  /**
   * Set up auto-hide controls on touch devices
   * @private
   */
  _setupAutoHide() {
    if (!MobileUtils.isMobile()) {return;}

    // Controls to auto-hide
    this.controlsElement = document.querySelector('.control-panel');

    if (!this.controlsElement) {return;}

    // Show controls initially
    this.controlsVisible = true;

    // Hide on touch start
    document.addEventListener('touchstart', () => this._hideControls(), { passive: true });

    // Show on tap
    document.addEventListener('touchend', () => this._showControls(), { passive: true });

    // Also handle click for non-touch interactions
    document.addEventListener('click', () => this._showControls());
  }

  /**
   * Hide controls with transition
   */
  _hideControls() {
    if (!this.controlsElement || !this.controlsVisible) {return;}

    this.controlsElement.style.transition = 'transform 0.3s ease-out';
    this.controlsElement.style.transform = 'translateX(-100%)';

    // On small screens, we can hide completely
    if (window.innerWidth <= 768) {
      this.controlsElement.style.display = 'none';
    }

    this.controlsVisible = false;
  }

  /**
   * Show controls
   */
  _showControls() {
    if (!this.controlsElement || this.controlsVisible) {return;}

    // Show first
    this.controlsElement.style.display = '';
    this.controlsElement.style.transform = 'translateX(0)';
    this.controlsElement.style.transition = 'transform 0.3s ease-out';

    // After animation, remove transition
    setTimeout(() => {
      if (this.controlsElement) {
        this.controlsElement.style.transition = '';
      }
    }, 300);

    this.controlsVisible = true;

    // Hide again after delay
    this._startHideTimer();
  }

  /**
   * Start auto-hide timer
   * @private
   */
  _startHideTimer() {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
    }

    this.hideTimer = setTimeout(() => {
      if (this.controlsVisible) {
        this._hideControls();
      }
    }, this.options.hideDelay);
  }

  /**
   * Toggle controls visibility
   */
  toggleVisibility() {
    if (this.controlsVisible) {
      this._hideControls();
    } else {
      this._showControls();
    }
  }

  /**
   * Check if mobile controls should be collapsed
   * @returns {boolean} True if controls should be collapsed
   */
  shouldCollapseControls() {
    return MobileUtils.isMobile() && MobileUtils.getScreenCategory() === 'small';
  }

  /**
   * Get mobile-friendly control layout
   * @returns {Object} Mobile layout options
   */
  getMobileLayout() {
    const category = MobileUtils.getScreenCategory();

    return {
      collapsed: category === 'small',
      touchOptimized: category !== 'large',
      compactControls: category === 'small' || category === 'medium',
    };
  }
}

/**
 * Touch-friendly button group for mobile
 */
export class TouchButtonGroup {
  /**
   * @param {HTMLElement} container - Container element
   * @param {Object} options - Button group options
   */
  constructor(container, options = {}) {
    this.container = container;
    this.buttons = [];
    this.activeButton = null;

    this.options = {
      allowMultiple: options.allowMultiple || false,
      onActiveChange: options.onActiveChange || null,
      ...options,
    };

    this._init();
  }

  /**
   * Initialize button group
   * @private
   */
  _init() {
    const buttonElements = this.container.querySelectorAll('button');
    buttonElements.forEach((btn, index) => {
      this.buttons.push({
        element: btn,
        index,
        active: false,
      });

      // Touch-friendly sizing
      btn.style.minWidth = '44px';
      btn.style.minHeight = '44px';

      // Add touch event handlers
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault(); // Prevent double firing
        this._handleButtonClick(index, e);
      });

      // Also handle click for desktop
      btn.addEventListener('click', (e) => {
        this._handleButtonClick(index, e);
      });
    });
  }

  /**
   * Handle button click
   * @param {number} index - Button index
   * @param {Event} e - Event
   * @private
   */
  _handleButtonClick(index, e) {
    const button = this.buttons[index];
    if (!button) {return;}

    if (this.options.allowMultiple) {
      // Toggle active state
      button.active = !button.active;
      this._updateButtonStyle(button);
    } else {
      // Single active button
      if (button.active) {return;} // Already active

      // Deactivate others
      this.buttons.forEach(b => {
        b.active = false;
        this._updateButtonStyle(b, false);
      });

      button.active = true;
      this._updateButtonStyle(button, true);
    }

    this.activeButton = button;

    if (this.options.onActiveChange) {
      this.options.onActiveChange(this.activeButton, e);
    }
  }

  /**
   * Update button style
   * @param {Object} button - Button object
   * @param {boolean} active - Active state
   * @private
   */
  _updateButtonStyle(button, active = button.active) {
    if (active) {
      button.element.classList.add('active');
      button.element.style.fontWeight = '600';
    } else {
      button.element.classList.remove('active');
      button.element.style.fontWeight = '';
    }
  }

  /**
   * Set active button by index
   * @param {number} index - Button index
   */
  setActive(index) {
    if (index < 0 || index >= this.buttons.length) {return;}

    this.buttons.forEach(b => this._updateButtonStyle(b, false));
    this.buttons[index].active = true;
    this._updateButtonStyle(this.buttons[index], true);
    this.activeButton = this.buttons[index];
  }

  /**
   * Get active button index
   * @returns {number|null} Active button index
   */
  getActiveIndex() {
    return this.activeButton ? this.activeButton.index : null;
  }
}

// Auto-initialize mobile optimizations when DOM is ready
export function initMobileOptimizations() {
  if (!MobileUtils.isMobile()) {
    console.log('Mobile optimization: Not running on mobile device');
    return null;
  }

  console.log('Mobile optimization: Initializing on mobile device');

  const optimizer = new MobilePerformanceOptimizer({
    maxFPS: 60,
    minFPS: 25,
    largeDataThreshold: 1000,
    useApproximation: true,
  });

  const uiOptimizations = new MobileUIOptimizations({
    autoHideControls: true,
    hideDelay: 3000,
  });

  return {
    optimizer,
    uiOptimizations,
    gestureHandler: null, // Will be created per canvas
  };
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingMobile = {
    MobileUtils,
    TouchGestureHandler,
    MobilePerformanceOptimizer,
    MobileUIOptimizations,
    TouchButtonGroup,
    initMobileOptimizations,
  };
}
