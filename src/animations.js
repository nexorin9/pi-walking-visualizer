/**
 * Animation Effects Module
 * Provides various animation effects for pi-walking paths:
 * - Path fade-out effect (路径渐隐动画)
 * - Particle trail effect (粒子轨迹效果)
 * - Glowing path effect (发光路径效果)
 */

/**
 * Configuration for animation effects
 */
export const DEFAULT_ANIMATION_CONFIG = {
  // Fade-out effect settings
  fadeOut: {
    enabled: false,
    trailLength: 20, // Number of trailing segments
    fadeRate: 0.1, // Amount to fade per frame
  },
  // Particle trail settings
  particleTrail: {
    enabled: false,
    particleCount: 50,
    particleSize: 2,
    particleSpeed: 1,
    particleColor: '#ffffff',
    particleLifetime: 30, // Frames
  },
  // Glowing effect settings
  glow: {
    enabled: false,
    glowColor: '#3498db',
    glowBlur: 10,
    glowIntensity: 0.8,
    pulseSpeed: 0, // 0 = static, >0 = pulsing speed
  },
  // Global settings
  global: {
    frameRate: 60,
    useHighQuality: true,
  },
};

/**
 * Fade-out Effect Manager
 * Creates a trailing fade-out effect behind the path
 */
export class FadeOutEffect {
  /**
   * @param {Object} options - Effect options
   * @param {number} options.trailLength - Number of trailing segments
   * @param {number} options.fadeRate - Opacity reduction per frame
   */
  constructor(options = {}) {
    this.options = { ...DEFAULT_ANIMATION_CONFIG.fadeOut, ...options };
    this.trail = []; // Stores previous positions with opacity
  }

  /**
   * Add a new point to the trail
   * @param {Object} point - Path point {x, y, angle, digit}
   * @param {string} color - Path color
   */
  addPoint(point, color) {
    this.trail.push({
      x: point.x,
      y: point.y,
      digit: point.digit,
      color: color,
      opacity: 1.0,
    });

    // Limit trail length
    if (this.trail.length > this.options.trailLength) {
      this.trail.shift();
    }
  }

  /**
   * Update all trail points (reduce opacity)
   * @returns {boolean} True if trail still has visible points
   */
  update() {
    let visibleCount = 0;
    for (const point of this.trail) {
      point.opacity -= this.options.fadeRate;
      if (point.opacity > 0.02) {
        visibleCount++;
      }
    }

    // Remove invisible points
    this.trail = this.trail.filter(p => p.opacity > 0.02);

    return visibleCount > 0;
  }

  /**
   * Draw the trail on canvas
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   */
  draw(ctx, transform) {
    if (this.trail.length < 2) {
      return;
    }

    ctx.lineWidth = 2; // Trail lines are thinner

    for (let i = 1; i < this.trail.length; i++) {
      const start = this.trail[i - 1];
      const end = this.trail[i];

      // Fade out effect
      ctx.globalAlpha = Math.min(start.opacity, end.opacity);
      ctx.strokeStyle = start.color;

      const startCanvas = {
        x: start.x * transform.scale + transform.offsetX,
        y: -start.y * transform.scale + transform.offsetY,
      };
      const endCanvas = {
        x: end.x * transform.scale + transform.offsetX,
        y: -end.y * transform.scale + transform.offsetY,
      };

      ctx.beginPath();
      ctx.moveTo(startCanvas.x, startCanvas.y);
      ctx.lineTo(endCanvas.x, endCanvas.y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1.0;
  }

  /**
   * Clear the trail
   */
  clear() {
    this.trail = [];
  }

  /**
   * Reset with new options
   * @param {Object} options - New options
   */
  reset(options = {}) {
    this.options = { ...this.options, ...options };
    this.clear();
  }
}

/**
 * Particle Trail Effect
 * Creates moving particles along the path
 */
export class ParticleTrailEffect {
  /**
   * @param {Object} options - Effect options
   * @param {number} options.particleCount - Number of particles
   * @param {number} options.particleSize - Base particle size
   * @param {number} options.particleSpeed - Movement speed
   * @param {string} options.particleColor - Particle color
   * @param {number} options.particleLifetime - Max frames per particle
   */
  constructor(options = {}) {
    this.options = { ...DEFAULT_ANIMATION_CONFIG.particleTrail, ...options };
    this.particles = [];
    this.path = [];
  }

  /**
   * Set the path for particles to follow
   * @param {Array} path - Path array [{x, y, angle, digit}, ...]
   */
  setPath(path) {
    this.path = path || [];
    this.particles = [];

    // Initialize particles along the path
    const step = Math.max(1, Math.floor(this.path.length / this.options.particleCount));
    for (let i = 0; i < this.path.length; i += step) {
      this.particles.push({
        pathIndex: i,
        progress: Math.random(), // 0-1 progress along segment
        age: 0,
        maxAge: this.options.particleLifetime * (0.5 + Math.random()),
        speed: this.options.particleSpeed * (0.5 + Math.random()),
        size: this.options.particleSize * (0.8 + Math.random() * 0.4),
        color: this._getParticleColor(),
      });
    }
  }

  /**
   * Get a random particle color
   * @returns {string} Color string
   * @private
   */
  _getParticleColor() {
    if (typeof this.options.particleColor === 'function') {
      return this.options.particleColor();
    }
    return this.options.particleColor;
  }

  /**
   * Update all particles
   * @param {number} maxIndex - Current path index
   * @returns {boolean} True if any particles remain
   */
  update(maxIndex) {
    let activeCount = 0;

    for (const particle of this.particles) {
      // Move particle forward
      particle.age += particle.speed * 0.1;

      // Wrap around path
      if (particle.age >= particle.maxAge) {
        particle.age = 0;
        particle.pathIndex = Math.floor(Math.random() * maxIndex);
      }

      // Update progress
      particle.progress += particle.speed * 0.02;
      if (particle.progress >= 1) {
        particle.pathIndex = (particle.pathIndex + 1) % maxIndex;
        particle.progress = 0;
      }

      if (particle.age < particle.maxAge) {
        activeCount++;
      }
    }

    // Reset particles if path changed
    if (this.path.length > 0 && maxIndex >= this.path.length) {
      this.setPath(this.path);
    }

    return activeCount > 0;
  }

  /**
   * Draw particles on canvas
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   */
  draw(ctx, transform) {
    if (this.path.length < 2 || this.particles.length === 0) {
      return;
    }

    ctx.fillStyle = this.options.particleColor;

    for (const particle of this.particles) {
      if (particle.age >= particle.maxAge) {
        continue;
      }

      // Calculate position between path points
      const currentIndex = particle.pathIndex;
      const nextIndex = (currentIndex + 1) % this.path.length;

      const currentPoint = this.path[currentIndex];
      const nextPoint = this.path[nextIndex];

      const x = currentPoint.x + (nextPoint.x - currentPoint.x) * particle.progress;
      const y = currentPoint.y + (nextPoint.y - currentPoint.y) * particle.progress;

      // Convert to canvas coordinates
      const canvasX = x * transform.scale + transform.offsetX;
      const canvasY = -y * transform.scale + transform.offsetY;

      // Calculate alpha based on age
      const alpha = 1 - particle.age / particle.maxAge;

      // Draw particle with size variation
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(canvasX, canvasY, particle.size * transform.scale * alpha, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1.0;
  }

  /**
   * Clear all particles
   */
  clear() {
    this.particles = [];
    this.path = [];
  }

  /**
   * Reset with new options
   * @param {Object} options - New options
   */
  reset(options = {}) {
    this.options = { ...this.options, ...options };
    this.clear();
  }
}

/**
 * Glowing Path Effect
 * Adds glow to the path with optional pulsing
 */
export class GlowEffect {
  /**
   * @param {Object} options - Effect options
   * @param {string} options.glowColor - Glow color
   * @param {number} options.glowBlur - Blur amount
   * @param {number} options.glowIntensity - Glow intensity (0-1)
   * @param {number} options.pulseSpeed - Pulse speed (0 = static)
   */
  constructor(options = {}) {
    this.options = { ...DEFAULT_ANIMATION_CONFIG.glow, ...options };
    this.time = 0;
  }

  /**
   * Calculate current glow intensity (with optional pulsing)
   * @returns {number} Intensity value
   * @private
   */
  _getIntensity() {
    if (this.options.pulseSpeed <= 0) {
      return this.options.glowIntensity;
    }

    // Pulse using sine wave
    this.time += this.options.pulseSpeed * 0.1;
    const pulse = (Math.sin(this.time) + 1) / 2; // 0-1
    return this.options.glowIntensity * (0.5 + 0.5 * pulse);
  }

  /**
   * Draw glowing path
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Array} path - Path array [{x, y, angle, digit}, ...]
   * @param {Object} transform - Transform {offsetX, offsetY, scale}
   * @param {Object} options - Drawing options
   */
  drawPath(ctx, path, transform, options = {}) {
    if (path.length < 2) {
      return;
    }

    const color = options.color || this.options.glowColor;
    const baseBlur = this.options.glowBlur;
    const intensity = this._getIntensity();

    // Draw shadow glow (multiple layers for better quality)
    for (let layer = 1; layer <= 3; layer++) {
      const blur = baseBlur * layer * (intensity / 3);
      const alpha = intensity / (layer * 3);

      if (blur <= 0.1) {
        continue;
      }

      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
      ctx.globalAlpha = alpha;

      // Draw path with glow
      ctx.beginPath();
      ctx.strokeStyle = color;

      for (let i = 1; i < path.length; i++) {
        const start = path[i - 1];
        const end = path[i];

        const startCanvas = {
          x: start.x * transform.scale + transform.offsetX,
          y: -start.y * transform.scale + transform.offsetY,
        };
        const endCanvas = {
          x: end.x * transform.scale + transform.offsetX,
          y: -end.y * transform.scale + transform.offsetY,
        };

        if (i === 1) {
          ctx.moveTo(startCanvas.x, startCanvas.y);
        }
        ctx.lineTo(endCanvas.x, endCanvas.y);
      }

      ctx.stroke();
    }

    // Draw actual path on top
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1.0;
    ctx.strokeStyle = options.lineColor || this.options.glowColor;

    // Adjust line width based on scale
    const lineWidth = (options.lineWidth || 1) * Math.max(1, transform.scale * 0.5);

    ctx.beginPath();
    for (let i = 1; i < path.length; i++) {
      const start = path[i - 1];
      const end = path[i];

      const startCanvas = {
        x: start.x * transform.scale + transform.offsetX,
        y: -start.y * transform.scale + transform.offsetY,
      };
      const endCanvas = {
        x: end.x * transform.scale + transform.offsetX,
        y: -end.y * transform.scale + transform.offsetY,
      };

      if (i === 1) {
        ctx.moveTo(startCanvas.x, startCanvas.y);
      }
      ctx.lineTo(endCanvas.x, endCanvas.y);
    }

    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  /**
   * Reset with new options
   * @param {Object} options - New options
   */
  reset(options = {}) {
    this.options = { ...this.options, ...options };
    this.time = 0;
  }
}

/**
 * Combined Animation Manager
 * Manages all animation effects together
 */
export class AnimationManager {
  /**
   * @param {Renderer} renderer - Renderer instance
   */
  constructor(renderer) {
    this.renderer = renderer;
    this.fadeOutEffect = new FadeOutEffect();
    this.particleTrailEffect = new ParticleTrailEffect();
    this.glowEffect = new GlowEffect();
    this.enabledEffects = {
      fadeOut: false,
      particleTrail: false,
      glow: false,
    };
  }

  /**
   * Enable an effect
   * @param {string} effectName - 'fadeOut', 'particleTrail', or 'glow'
   * @param {Object} options - Effect options
   */
  enableEffect(effectName, options = {}) {
    if (effectName === 'fadeOut') {
      this.fadeOutEffect.reset(options);
      this.enabledEffects.fadeOut = true;
    } else if (effectName === 'particleTrail') {
      this.particleTrailEffect.reset(options);
      this.enabledEffects.particleTrail = true;
    } else if (effectName === 'glow') {
      this.glowEffect.reset(options);
      this.enabledEffects.glow = true;
    }
  }

  /**
   * Disable an effect
   * @param {string} effectName - Effect to disable
   */
  disableEffect(effectName) {
    if (effectName === 'fadeOut') {
      this.fadeOutEffect.clear();
      this.enabledEffects.fadeOut = false;
    } else if (effectName === 'particleTrail') {
      this.particleTrailEffect.clear();
      this.enabledEffects.particleTrail = false;
    } else if (effectName === 'glow') {
      this.enabledEffects.glow = false;
    }
  }

  /**
   * Set the current path for all effects
   * @param {Array} path - Path array
   */
  setPath(path) {
    this.particleTrailEffect.setPath(path);
  }

  /**
   * Add a point to fade-out trail
   * @param {Object} point - Path point
   * @param {string} color - Path color
   */
  addPointToTrail(point, color) {
    this.fadeOutEffect.addPoint(point, color);
  }

  /**
   * Update all effects
   * @param {number} maxIndex - Current path index
   * @returns {boolean} True if any effect is active
   */
  update(maxIndex) {
    let isActive = false;

    if (this.enabledEffects.fadeOut) {
      isActive = this.fadeOutEffect.update() || isActive;
    }

    if (this.enabledEffects.particleTrail) {
      isActive = this.particleTrailEffect.update(maxIndex) || isActive;
    }

    return isActive;
  }

  /**
   * Draw all effects
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {Array} path - Path array
   * @param {Object} transform - Transform
   * @param {Object} options - Drawing options
   */
  draw(ctx, path, transform, options = {}) {
    // Draw fade-out trail first (background)
    if (this.enabledEffects.fadeOut) {
      this.fadeOutEffect.draw(ctx, transform);
    }

    // Draw glow effect
    if (this.enabledEffects.glow) {
      this.glowEffect.drawPath(ctx, path, transform, options);
    } else {
      // Normal drawing if glow disabled
      ctx.strokeStyle = options.color || this.renderer.options.lineColor;
      ctx.lineWidth = (options.lineWidth || this.renderer.options.lineWidth) * this.renderer.scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 0;

      ctx.beginPath();
      for (let i = 1; i < path.length; i++) {
        const start = path[i - 1];
        const end = path[i];

        const startCanvas = {
          x: start.x * transform.scale + transform.offsetX,
          y: -start.y * transform.scale + transform.offsetY,
        };
        const endCanvas = {
          x: end.x * transform.scale + transform.offsetX,
          y: -end.y * transform.scale + transform.offsetY,
        };

        if (i === 1) {
          ctx.moveTo(startCanvas.x, startCanvas.y);
        }
        ctx.lineTo(endCanvas.x, endCanvas.y);
      }
      ctx.stroke();
    }

    // Draw particle trail on top
    if (this.enabledEffects.particleTrail) {
      this.particleTrailEffect.draw(ctx, transform);
    }
  }

  /**
   * Reset all effects
   */
  reset() {
    this.fadeOutEffect.clear();
    this.particleTrailEffect.clear();
    this.glowEffect.reset();
    this.enabledEffects = {
      fadeOut: false,
      particleTrail: false,
      glow: false,
    };
  }

  /**
   * Get current configuration
   * @returns {Object} Configuration object
   */
  getConfig() {
    return {
      fadeOut: { ...this.fadeOutEffect.options },
      particleTrail: { ...this.particleTrailEffect.options },
      glow: { ...this.glowEffect.options },
      enabled: { ...this.enabledEffects },
    };
  }

  /**
   * Apply configuration
   * @param {Object} config - Configuration object
   */
  applyConfig(config) {
    if (config.fadeOut) {
      this.fadeOutEffect.reset(config.fadeOut);
    }
    if (config.particleTrail) {
      this.particleTrailEffect.reset(config.particleTrail);
    }
    if (config.glow) {
      this.glowEffect.reset(config.glow);
    }
    if (config.enabled) {
      this.enabledEffects = { ...config.enabled };
    }
  }
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingAnimations = {
    FadeOutEffect,
    ParticleTrailEffect,
    GlowEffect,
    AnimationManager,
    DEFAULT_ANIMATION_CONFIG,
  };
}
