/**
 * Worker Manager - Simplifies Web Worker usage for path calculations
 * Handles communication, progress tracking, and error handling
 */

import { createMapper } from './mapper.js';
import { getConstantDigits } from './constants.js';

/**
 * WorkerManager class for managing the path calculation worker
 */
export class WorkerManager {
  /**
   * @param {Object} options - WorkerManager options
   * @param {string} options.workerUrl - URL to the worker script
   * @param {number} options.batchSize - Number of steps per progress update
   */
  constructor(options = {}) {
    this.workerUrl = options.workerUrl || new URL('./path-worker.js', import.meta.url).href;
    this.batchSize = options.batchSize || 100;

    this.worker = null;
    this.isReady = false;
    this.callbacks = {
      onReady: null,
      onProgress: null,
      onPathReady: null,
      onComplete: null,
      onError: null,
    };
    this.pendingTasks = [];
    this.currentTaskId = 0;
  }

  /**
   * Initialize the worker
   */
  async init() {
    if (this.worker) {
      return;
    }

    return new Promise((resolve, reject) => {
      try {
        this.worker = new Worker(this.workerUrl, { type: 'module' });

        this.worker.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        this.worker.onerror = (error) => {
          console.error('Worker error:', error);
          if (this.callbacks.onError) {
            this.callbacks.onError(error);
          }
          // Try to recover by restarting worker
          this.restartWorker();
        };

        // Wait for worker to be ready
        const timeout = setTimeout(() => {
          reject(new Error('Worker initialization timeout'));
        }, 5000);

        this.callbacks.onReady = (worker) => {
          clearTimeout(timeout);
          this.isReady = true;
          resolve(worker);
        };

        // Handle immediate ready message
        this.readyCallback = (worker) => {
          if (this.callbacks.onReady) {
            this.callbacks.onReady(worker);
          }
        };

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Restart the worker after an error
   */
  restartWorker() {
    if (this.worker) {
      this.worker.terminate();
    }
    this.isReady = false;
    this.init().catch((err) => {
      console.error('Failed to restart worker:', err);
    });
  }

  /**
   * Handle messages from worker
   * @param {Object} message - Message from worker
   */
  handleMessage(message) {
    const { type, data } = message;

    switch (type) {
      case 'ready':
        if (this.callbacks.onReady) {
          this.callbacks.onReady(this.worker);
        }
        break;

      case 'initialized':
        // Worker is ready for calculations
        this.processPendingTasks();
        break;

      case 'progress':
        if (this.callbacks.onProgress) {
          this.callbacks.onProgress(data.progress, data.currentIndex);
        }
        break;

      case 'pathReady':
        if (this.callbacks.onPathReady) {
          this.callbacks.onPathReady(data.path);
        }
        if (this.callbacks.onComplete) {
          this.callbacks.onComplete(data.path);
        }
        break;

      case 'reset':
        console.log('Worker reset');
        break;

      case 'batchProgress':
        if (this.callbacks.onBatchProgress) {
          this.callbacks.onBatchProgress(data.progress, data.pathIndex);
        }
        break;

      case 'batchComplete':
        if (this.callbacks.onBatchComplete) {
          this.callbacks.onBatchComplete(data);
        }
        break;

      default:
        console.warn(`Unknown message type: ${type}`);
    }
  }

  /**
   * Register callback functions
   * @param {Object} callbacks - Callback functions
   */
  on(callbacks) {
    Object.assign(this.callbacks, callbacks);
  }

  /**
   * Calculate path using worker
   * @param {Object} options - Path calculation options
   * @param {string} options.constant - Constant name ('pi', 'e', 'sqrt2', 'phi')
   * @param {string} options.mapperType - Mapper type
   * @param {number} options.steps - Number of steps
   * @param {Object} options.mapperOptions - Mapper options
   * @param {number} options.stepSize - Step size
   * @param {Object} options.startPosition - Start position
   * @param {number} options.startAngle - Start angle
   * @returns {Promise} Promise that resolves with the path
   */
  calculatePath(options = {}) {
    if (!this.isReady) {
      return this.init().then(() => this.calculatePath(options));
    }

    const constant = options.constant || 'pi';
    const mapperType = options.mapperType || 'fixed';
    const steps = options.steps || 1000;
    const stepSize = options.stepSize || 10;
    const startPosition = options.startPosition || { x: 0, y: 0 };
    const startAngle = options.startAngle || 0;

    return new Promise((resolve, reject) => {
      const taskId = ++this.currentTaskId;

      // Load digits
      getConstantDigits(constant, steps + 100).then((digits) => {
        // Create mapper
        const mapper = createMapper(mapperType, options.mapperOptions || {});

        // Initialize worker with configuration
        this.worker.postMessage({
          type: 'initialize',
          data: {
            digits,
            mapper,
            stepSize,
            startPosition,
            startAngle,
          },
        });

        // Track progress
        let lastProgress = 0;
        this.callbacks.onProgress = (progress) => {
          const progressDiff = progress - lastProgress;
          if (progressDiff >= 0.01) { // Update every 1%
            if (options.onProgress) {
              options.onProgress(progress);
            }
            lastProgress = progress;
          }
        };

        // Get result when complete
        this.callbacks.onPathReady = (path) => {
          this.callbacks.onProgress = null;
          this.callbacks.onPathReady = null;
          resolve(path);
        };

        this.callbacks.onError = (error) => {
          this.callbacks.onProgress = null;
          this.callbacks.onPathReady = null;
          reject(error);
        };

        // Start calculation
        this.worker.postMessage({
          type: 'calculatePath',
          data: {
            steps,
            batchSize: this.batchSize,
          },
        });

      }).catch(reject);
    });
  }

  /**
   * Calculate path synchronously (returns complete result at end)
   * @param {Object} options - Path calculation options
   * @returns {Promise} Promise that resolves with the path
   */
  calculatePathSync(options = {}) {
    if (!this.isReady) {
      return this.init().then(() => this.calculatePathSync(options));
    }

    const constant = options.constant || 'pi';
    const mapperType = options.mapperType || 'fixed';
    const steps = options.steps || 1000;
    const stepSize = options.stepSize || 10;
    const startPosition = options.startPosition || { x: 0, y: 0 };
    const startAngle = options.startAngle || 0;

    return new Promise((resolve, reject) => {
      getConstantDigits(constant, steps + 100).then((digits) => {
        const mapper = createMapper(mapperType, options.mapperOptions || {});

        this.worker.postMessage({
          type: 'initialize',
          data: {
            digits,
            mapper,
            stepSize,
            startPosition,
            startAngle,
          },
        });

        this.callbacks.onPathReady = (path) => {
          this.callbacks.onPathReady = null;
          resolve(path);
        };

        this.callbacks.onError = (error) => {
          this.callbacks.onPathReady = null;
          reject(error);
        };

        this.worker.postMessage({
          type: 'calculatePathSync',
          data: { steps },
        });

      }).catch(reject);
    });
  }

  /**
   * Calculate multiple paths in batch (for comparison)
   * @param {Array} configs - Array of path configuration objects
   * @returns {Promise} Promise that resolves with array of paths
   */
  calculateBatch(configs = []) {
    if (!this.isReady) {
      return this.init().then(() => this.calculateBatch(configs));
    }

    if (configs.length === 0) {
      return Promise.resolve([]);
    }

    const results = [];
    let completed = 0;

    return new Promise((resolve, reject) => {
      this.callbacks.onBatchComplete = (data) => {
        results[data.pathIndex] = {
          path: data.paths[0],
          constant: data.constant,
          mapperType: data.mapperType,
        };
        completed++;

        if (completed === configs.length) {
          this.callbacks.onBatchComplete = null;
          resolve(results);
        }
      };

      this.callbacks.onError = (error) => {
        this.callbacks.onBatchComplete = null;
        reject(error);
      };

      // Send each config to worker
      configs.forEach((config, index) => {
        this.worker.postMessage({
          type: 'calculateBatch',
          data: {
            config: {
              constant: config.constant || 'pi',
              mapperType: config.mapperType || 'fixed',
              steps: config.steps || 1000,
              stepSize: config.stepSize || 10,
              mapperOptions: config.mapperOptions || {},
            },
            pathIndex: index,
          },
        });
      });
    });
  }

  /**
   * Reset the worker
   */
  reset() {
    if (this.worker && this.isReady) {
      this.worker.postMessage({ type: 'reset' });
    }
  }

  /**
   * Terminate the worker
   */
  terminate() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.isReady = false;
    }
  }

  /**
   * Check if worker is available
   * @returns {boolean} True if worker is ready
   */
  isAvailable() {
    return this.isReady && this.worker !== null;
  }
}

// Export singleton instance
export const workerManager = new WorkerManager();
