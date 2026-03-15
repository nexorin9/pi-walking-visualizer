/**
 * Path Worker - Web Worker for calculating pi-walking paths
 * Offloads path computation from the main thread to keep UI responsive
 */

import { Mapper, FixedAngleMapper, SectorMapper, RandomMapper, CircularMapper, WilsonMapper, NaturalMapper, CustomAngleMapper, createMapper } from '../src/mapper.js';
import { getConstantDigits } from '../src/constants.js';

// State for the worker
let currentDigits = [];
let currentMapper = null;
let currentStepSize = 1;
let currentStartPosition = { x: 0, y: 0 };
let currentStartAngle = 0;
let currentPosition = { x: 0, y: 0 };
let currentAngle = 0;
let.currentIndex = 0;

/**
 * Reset worker state
 */
function resetWorker() {
  currentDigits = [];
  currentMapper = null;
  currentStepSize = 1;
  currentStartPosition = { x: 0, y: 0 };
  currentStartAngle = 0;
  currentPosition = { x: 0, y: 0 };
  currentAngle = 0;
  currentIndex = 0;
}

/**
 * Map a digit to an angle using the current mapper
 * @param {number} digit - The digit to map (0-9)
 * @returns {number} The mapped angle in degrees
 */
function mapDigit(digit) {
  if (!currentMapper) {
    return 0;
  }
  return currentMapper.map(digit, currentAngle);
}

/**
 * Calculate the next position based on current position, angle, and step size
 * @param {number} angle - Angle in degrees
 * @param {Object} position - Current {x, y}
 * @returns {Object} New position {x, y}
 */
function calculateNextPosition(angle, position) {
  const radians = -angle * (Math.PI / 180);
  return {
    x: position.x + currentStepSize * Math.cos(radians),
    y: position.y + currentStepSize * Math.sin(radians)
  };
}

/**
 * Process a batch of steps
 * @param {Object} options - Processing options
 * @param {number} options.steps - Number of steps to process
 * @param {number} options.batchSize - Number of steps to process per message
 * @returns {Object} Result containing path points and progress
 */
function processSteps(options = {}) {
  const steps = options.steps || 1000;
  const batchSize = options.batchSize || 100;
  const result = {
    points: [],
    progress: 0,
    currentIndex: currentIndex,
    isComplete: false,
  };

  const stepsToProcess = Math.min(steps, currentDigits.length - currentIndex);

  for (let i = 0; i < stepsToProcess; i++) {
    const digit = parseInt(currentDigits[currentIndex + i], 10);
    const angle = mapDigit(digit);

    // Update position
    currentPosition = calculateNextPosition(angle, currentPosition);
    currentAngle = angle;

    // Add point to result
    result.points.push({
      x: currentPosition.x,
      y: currentPosition.y,
      angle: angle,
      digit: digit,
      step: currentIndex + i + 1,
    });

    // Send progress update every batchSize steps
    if ((i + 1) % batchSize === 0) {
      result.progress = (i + 1) / stepsToProcess;
      postMessage({
        type: 'progress',
        progress: result.progress,
        currentIndex: currentIndex + i + 1,
      });
    }
  }

  currentIndex += stepsToProcess;
  result.progress = currentIndex / currentDigits.length;
  result.isComplete = currentIndex >= currentDigits.length;

  return result;
}

/**
 * Initialize the worker with configuration
 * @param {Object} config - Worker configuration
 */
function initializeWorker(config) {
  currentDigits = config.digits || [];
  currentMapper = config.mapper || new FixedAngleMapper();
  currentStepSize = config.stepSize || 1;
  currentStartPosition = { ...config.startPosition || { x: 0, y: 0 } };
  currentStartAngle = config.startAngle || 0;

  // Reset position state
  currentPosition = { ...currentStartPosition };
  currentAngle = currentStartAngle;
  currentIndex = 0;

  postMessage({
    type: 'initialized',
    status: 'ready',
  });
}

/**
 * Handle messages from main thread
 * @param {MessageEvent} event - Message event
 */
self.onmessage = function(event) {
  const { type, data } = event.data;

  switch (type) {
    case 'initialize':
      initializeWorker(data);
      break;

    case 'calculatePath':
      // Start calculating path and send progress updates
      processSteps({
        steps: data.steps,
        batchSize: data.batchSize || 100,
      });
      break;

    case 'calculatePathSync':
      // Calculate path synchronously and return complete result
      const result = processSteps({
        steps: data.steps,
        batchSize: data.steps, // Send only final update
      });
      postMessage({
        type: 'pathReady',
        path: result.points,
        progress: 1,
        currentIndex: currentIndex,
        isComplete: result.isComplete,
      });
      break;

    case 'reset':
      resetWorker();
      postMessage({
        type: 'reset',
        status: 'reset',
      });
      break;

    case 'calculateBatch':
      // Calculate multiple paths for comparison
      const paths = [];
      const config = data.config;
      const digits = getConstantDigits(config.constant, config.steps + 100);

      // Create mapper
      const mapper = createMapper(config.mapperType, config.mapperOptions || {});

      // Calculate path
      let pos = { x: 0, y: 0 };
      let angle = 0;
      const path = [];

      for (let i = 0; i < config.steps; i++) {
        const digit = parseInt(digits[i], 10);
        const nextAngle = mapper.map(digit, angle);
        const radians = -nextAngle * (Math.PI / 180);
        pos = {
          x: pos.x + config.stepSize * Math.cos(radians),
          y: pos.y + config.stepSize * Math.sin(radians),
        };
        angle = nextAngle;

        path.push({
          x: pos.x,
          y: pos.y,
          angle: angle,
          digit: digit,
          step: i + 1,
        });

        // Send progress every 100 steps
        if ((i + 1) % 100 === 0) {
          postMessage({
            type: 'batchProgress',
            progress: (i + 1) / config.steps,
            pathIndex: data.pathIndex,
          });
        }
      }

      paths.push(path);

      postMessage({
        type: 'batchComplete',
        paths: paths,
        pathIndex: data.pathIndex,
        constant: config.constant,
        mapperType: config.mapperType,
      });
      break;

    default:
      console.warn(`Unknown message type: ${type}`);
  }
};

// Signal that worker is ready
self.postMessage({
  type: 'ready',
  workerId: 'path-worker',
});
