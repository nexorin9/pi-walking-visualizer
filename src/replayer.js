/**
 * Path Replayer Module
 * Provides functionality to load and replay path data from JSON files
 */

/**
 * Replayer class for loading and replaying path data
 */
export class Replayer {
  /**
   * @param {Object} options - Replayer options
   * @param {Renderer} options.renderer - Renderer instance for drawing
   * @param {Function} options.onStep - Callback for each step during replay
   * @param {Function} options.onComplete - Callback when replay is complete
   */
  constructor(options = {}) {
    this.renderer = options.renderer || null;
    this.onStep = options.onStep || null;
    this.onComplete = options.onComplete || null;

    // Replay state
    this.path = [];
    this.currentIndex = 0;
    this.isReplaying = false;
    this.replayTimer = null;
    this.stepsPerFrame = 1;

    // Statistics
    this.replayStats = {
      startTime: null,
      endTime: null,
      duration: 0,
    };
  }

  /**
   * Load path data from JSON object
   * @param {Object} data - Path data object
   * @returns {Object} Loaded path data with metadata
   */
  loadPathData(data) {
    if (!data || !data.path) {
      throw new Error('Invalid path data: missing path array');
    }

    if (!Array.isArray(data.path) || data.path.length < 2) {
      throw new Error('Invalid path data: path must have at least 2 points');
    }

    // Validate path structure
    const firstPoint = data.path[0];
    if (!('x' in firstPoint) || !('y' in firstPoint)) {
      throw new Error('Invalid path data: path points must have x and y coordinates');
    }

    this.path = data.path;
    this.currentIndex = 0;
    this.isReplaying = false;

    return {
      path: this.path,
      metadata: data.metadata || null,
      valid: true,
    };
  }

  /**
   * Load path data from JSON string
   * @param {string} jsonString - JSON string containing path data
   * @returns {Object} Loaded path data with metadata
   */
  loadPathFromJSON(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      return this.loadPathData(data);
    } catch (e) {
      throw new Error(`Failed to parse JSON: ${e.message}`);
    }
  }

  /**
   * Load path data from file input
   * @param {File} file - File object to load
   * @returns {Promise<Object>} Loaded path data
   */
  loadPathFromFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || file.type !== 'application/json') {
        reject(new Error('Invalid file: must be a JSON file'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const result = this.loadPathFromJSON(event.target.result);
          resolve(result);
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  /**
   * Start replaying the loaded path
   * @param {Object} options - Replay options
   * @param {number} options.stepsPerFrame - Steps to advance per frame (default: 1)
   * @param {number} options.speed - Animation speed (1-100, default: 50)
   * @param {boolean} options.clearBefore -

 null
   */
  startReplay(options = {}) {
    if (!this.path || this.path.length < 2) {
      throw new Error('No path data loaded. Call loadPathData() first.');
    }

    if (this.isReplaying) {
      this.stopReplay();
    }

    this.stepsPerFrame = options.stepsPerFrame || 1;
    const speed = options.speed || 50;

    this.isReplaying = true;
    this.currentIndex = 0;
    this.replayStats.startTime = Date.now();

    const replayLoop = () => {
      if (!this.isReplaying) {return;}

      // Calculate how many steps to advance
      const stepsToAdvance = Math.max(1, Math.floor(this.stepsPerFrame * (speed / 50)));

      let advanced = false;
      for (let i = 0; i < stepsToAdvance; i++) {
        if (this.currentIndex < this.path.length - 1) {
          this.currentIndex++;
          advanced = true;

          // Call onStep callback if provided
          if (this.onStep) {
            this.onStep({
              currentIndex: this.currentIndex,
              totalSteps: this.path.length - 1,
              currentPoint: this.path[this.currentIndex],
              progress: this.currentIndex / (this.path.length - 1),
            });
          }
        }
      }

      // Render current path segment if renderer is available
      if (this.renderer && advanced) {
        this.renderer.drawPath(this.path.slice(0, this.currentIndex + 1), {
          color: options.color,
          backgroundColor: options.backgroundColor,
        });
      }

      // Check if replay is complete
      if (this.currentIndex >= this.path.length - 1) {
        this.isReplaying = false;
        this.replayStats.endTime = Date.now();
        this.replayStats.duration = this.replayStats.endTime - this.replayStats.startTime;

        if (this.onComplete) {
          this.onComplete({
            path: this.path,
            stats: this.replayStats,
          });
        }
      } else {
        this.replayTimer = requestAnimationFrame(replayLoop);
      }
    };

    // Start the replay loop
    this.replayTimer = requestAnimationFrame(replayLoop);

    return {
      path: this.path,
      currentStep: 0,
      totalSteps: this.path.length - 1,
    };
  }

  /**
   * Pause the current replay
   */
  pauseReplay() {
    if (this.isReplaying && this.replayTimer) {
      cancelAnimationFrame(this.replayTimer);
      this.replayTimer = null;
      this.isReplaying = false;
      return true;
    }
    return false;
  }

  /**
   * Resume the paused replay
   * @param {Object} options - Replay options
   */
  resumeReplay(options = {}) {
    if (!this.isReplaying) {
      // Recalculate stepsPerFrame based on previous speed
      this.startReplay(options);
      return true;
    }
    return false;
  }

  /**
   * Stop the current replay
   */
  stopReplay() {
    if (this.replayTimer) {
      cancelAnimationFrame(this.replayTimer);
      this.replayTimer = null;
    }
    this.isReplaying = false;
    return true;
  }

  /**
   * Reset the replay to the beginning
   */
  resetReplay() {
    this.stopReplay();
    this.currentIndex = 0;
    return this;
  }

  /**
   * Jump to a specific step
   * @param {number} step - Step index to jump to
   */
  jumpToStep(step) {
    if (!this.path || this.path.length === 0) {
      return false;
    }

    this.stopReplay();
    this.currentIndex = Math.max(0, Math.min(step, this.path.length - 1));

    // Render up to the target step
    if (this.renderer) {
      this.renderer.drawPath(this.path.slice(0, this.currentIndex + 1));
    }

    return {
      currentIndex: this.currentIndex,
      point: this.path[this.currentIndex],
    };
  }

  /**
   * Get current replay state
   * @returns {Object} Current state
   */
  getState() {
    return {
      isReplaying: this.isReplaying,
      currentIndex: this.currentIndex,
      totalSteps: this.path.length - 1,
      pathLength: this.path.length,
      path: [...this.path], // Return a copy
    };
  }

  /**
   * Calculate replay duration estimate
   * @param {number} steps - Number of steps (default: full path)
   * @param {number} speed - Speed setting (1-100)
   * @returns {number} Estimated duration in milliseconds
   */
  estimateDuration(steps = null, speed = 50) {
    const totalSteps = steps ?? this.path.length - 1;
    if (totalSteps <= 0) {return 0;}

    const frameInterval = Math.max(10, 200 - speed * 1.8);
    const stepsPerFrame = Math.max(1, Math.floor(this.stepsPerFrame * (speed / 50)));

    return Math.ceil((totalSteps / stepsPerFrame) * frameInterval);
  }

  /**
   * Export path data
   * @param {string} filename - Filename for export (default: 'pi-walking-replay')
   * @returns {string} Download URL
   */
  exportReplayData(filename = 'pi-walking-replay') {
    if (!this.path || this.path.length < 2) {
      console.warn('Cannot export: no path data');
      return null;
    }

    const exportData = {
      metadata: {
        version: '1.0',
        timestamp: new Date().toISOString(),
        pathLength: this.path.length,
        source: 'Pi Walking Visualizer - Replayer',
      },
      path: this.path,
    };

    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${filename}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);

    return url;
  }

  /**
   * Replay a specific path from scratch
   * @param {Array} path - Path array to replay
   * @param {Object} options - Replay options
   * @returns {Object} Replay result
   */
  replayPath(path, options = {}) {
    this.loadPathData(path);
    return this.startReplay(options);
  }
}

/**
 * PathFileLoader class for loading path data from files
 */
export class PathFileLoader {
  /**
   * @param {Object} options - Loader options
   */
  constructor(options = {}) {
    this.onLoad = options.onLoad || null;
    this.onError = options.onError || null;
  }

  /**
   * Create a file input element for path data
   * @returns {HTMLInputElement} File input element
   */
  createFileInput() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.multiple = false;

    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        this.loadFile(file);
      }
    });

    return input;
  }

  /**
   * Load a file and parse path data
   * @param {File} file - File to load
   * @returns {Promise<Object>} Loaded path data
   */
  loadFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('No file selected'));
        return;
      }

      if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
        reject(new Error('Invalid file: must be a JSON file (.json)'));
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          resolve(data);
          if (this.onLoad) {
            this.onLoad(data);
          }
        } catch (e) {
          reject(new Error(`Failed to parse JSON: ${e.message}`));
          if (this.onError) {
            this.onError(e);
          }
        }
      };
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
        if (this.onError) {
          this.onError(new Error('Failed to read file'));
        }
      };
      reader.readAsText(file);
    });
  }

  /**
   * Parse path data from JSON string
   * @param {string} jsonString - JSON string
   * @returns {Object} Parsed path data
   */
  parseJSON(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (!data.path) {
        throw new Error('Missing path array in JSON data');
      }
      return data;
    } catch (e) {
      throw new Error(`Invalid JSON: ${e.message}`);
    }
  }
}

/**
 * Create a Replayer instance
 * @param {Object} options - Replayer options
 * @returns {Replayer} Replayer instance
 */
export function createReplayer(options = {}) {
  return new Replayer(options);
}

/**
 * Create a PathFileLoader instance
 * @param {Object} options - Loader options
 * @returns {PathFileLoader} Loader instance
 */
export function createFileLoader(options = {}) {
  return new PathFileLoader(options);
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingReplayer = {
    Replayer,
    PathFileLoader,
    createReplayer,
    createFileLoader,
  };
}
