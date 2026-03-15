/**
 * Performance Stats Monitor
 * FPS monitoring, memory usage tracking, performance report export
 */

/**
 * FPS Monitor - Tracks frames per second
 */
export class FPSMonitor {
    constructor() {
        this.frameCount = 0;
        this.lastTime = performance.now();
        this.currentFPS = 60;
        this.fpsHistory = [];
        this.maxHistory = 60; // Keep last 60 frames for smoothing
        this.thresholds = {
            excellent: 55,
            good: 30,
            acceptable: 15,
            poor: 5
        };
    }

    /**
     * Record a frame
     */
    recordFrame() {
        const now = performance.now();
        this.frameCount++;

        // Calculate FPS every 500ms
        if (now - this.lastTime >= 500) {
            this.currentFPS = (this.frameCount * 1000) / (now - this.lastTime);
            this.fpsHistory.push(this.currentFPS);

            // Keep history limited
            if (this.fpsHistory.length > this.maxHistory) {
                this.fpsHistory.shift();
            }

            this.frameCount = 0;
            this.lastTime = now;
        }
    }

    /**
     * Get current FPS
     * @returns {number}
     */
    getFPS() {
        return this.currentFPS;
    }

    /**
     * Get average FPS over history
     * @returns {number}
     */
    getAverageFPS() {
        if (this.fpsHistory.length === 0) {
            return this.currentFPS;
        }
        const sum = this.fpsHistory.reduce((a, b) => a + b, 0);
        return sum / this.fpsHistory.length;
    }

    /**
     * Get FPS status
     * @returns {string} 'excellent', 'good', 'acceptable', 'poor', 'critical'
     */
    getStatus() {
        const fps = this.getAverageFPS();
        if (fps >= this.thresholds.excellent) {
            return 'excellent';
        }
        if (fps >= this.thresholds.good) {
            return 'good';
        }
        if (fps >= this.thresholds.acceptable) {
            return 'acceptable';
        }
        if (fps >= this.thresholds.poor) {
            return 'poor';
        }
        return 'critical';
    }

    /**
     * Get FPS history
     * @returns {number[]}
     */
    getHistory() {
        return [...this.fpsHistory];
    }

    /**
     * Get minimum FPS in history
     * @returns {number}
     */
    getMinFPS() {
        return this.fpsHistory.length > 0
            ? Math.min(...this.fpsHistory)
            : this.currentFPS;
    }

    /**
     * Get maximum FPS in history
     * @returns {number}
     */
    getMaxFPS() {
        return this.fpsHistory.length > 0
            ? Math.max(...this.fpsHistory)
            : this.currentFPS;
    }
}

/**
 * Memory Monitor - Tracks memory usage (where available)
 */
export class MemoryMonitor {
    constructor() {
        this.history = [];
        this.maxHistory = 100;
        this.pollingInterval = 1000; // 1 second
        this.poller = null;
        this.sampleCount = 0;
    }

    /**
     * Start polling memory usage
     */
    start() {
        if (this.poller) {
            return;
        }
        this.poller = setInterval(() => {
            this.sample();
        }, this.pollingInterval);
    }

    /**
     * Stop polling memory usage
     */
    stop() {
        if (this.poller) {
            clearInterval(this.poller);
            this.poller = null;
        }
    }

    /**
     * Take a memory sample
     */
    sample() {
        if (!performance.memory) {
            return;
        }

        const memoryInfo = {
            timestamp: Date.now(),
            usedJSHeap: performance.memory.usedJSHeapSize,
            totalJSHeap: performance.memory.totalJSHeapSize,
            usedMB: Math.round(performance.memory.usedJSHeapSize / (1024 * 1024)),
            totalMB: Math.round(performance.memory.totalJSHeapSize / (1024 * 1024)),
            usagePercent: Math.round(
                (performance.memory.usedJSHeapSize / performance.memory.totalJSHeapSize) * 100
            )
        };

        this.history.push(memoryInfo);
        this.sampleCount++;

        // Keep history limited
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }
    }

    /**
     * Get current memory info (last sample)
     * @returns {object|null}
     */
    getCurrent() {
        if (this.history.length === 0) {
            return null;
        }
        return this.history[this.history.length - 1];
    }

    /**
     * Get average memory usage
     * @returns {object|null}
     */
    getAverage() {
        if (this.history.length === 0) {
            return null;
        }

        const sum = this.history.reduce((acc, sample) => ({
            usedJSHeap: acc.usedJSHeap + sample.usedJSHeap,
            totalJSHeap: acc.totalJSHeap + sample.totalJSHeap
        }), { usedJSHeap: 0, totalJSHeap: 0 });

        const avgCount = this.history.length;
        return {
            usedMB: Math.round(sum.usedJSHeap / avgCount / (1024 * 1024)),
            totalMB: Math.round(sum.totalJSHeap / avgCount / (1024 * 1024)),
            usagePercent: Math.round(
                (sum.usedJSHeap / sum.totalJSHeap) * 100
            )
        };
    }

    /**
     * Get memory history
     * @returns {object[]}
     */
    getHistory() {
        return [...this.history];
    }

    /**
     * Get minimum usage percent
     * @returns {number|null}
     */
    getMinUsage() {
        if (this.history.length === 0) {
            return null;
        }
        return Math.min(...this.history.map(h => h.usagePercent));
    }

    /**
     * Get maximum usage percent
     * @returns {number|null}
     */
    getMaxUsage() {
        if (this.history.length === 0) {
            return null;
        }
        return Math.max(...this.history.map(h => h.usagePercent));
    }

    /**
     * Check if memory usage is high (>80%)
     * @returns {boolean}
     */
    isHighMemory() {
        const current = this.getCurrent();
        return current && current.usagePercent > 80;
    }
}

/**
 * Performance Stats - Main stats aggregation
 */
export class PerformanceStats {
    constructor() {
        this.fpsMonitor = new FPSMonitor();
        this.memoryMonitor = new MemoryMonitor();

        // Timing metrics
        this.renderTimes = [];
        this.maxRenderHistory = 100;

        // Feature usage tracking
        this.featureUsage = {
            animations: 0,
            zoomEvents: 0,
            panEvents: 0
        };

        // Performance categories
        this.categories = {
            rendering: { label: 'Rendering', elapsed: 0, count: 0 },
            calculation: { label: 'Calculation', elapsed: 0, count: 0 },
            renderingPixelCount: 0,
            pathLength: 0
        };
    }

    /**
     * Start performance measurement for a category
     * @param {string} category - Category name
     * @returns {Function} - End measurement function
     */
    measure(category) {
        const start = performance.now();
        return (label = category) => {
            const elapsed = performance.now() - start;
            this.recordTime(category, elapsed);
            return elapsed;
        };
    }

    /**
     * Record timing for a category
     * @param {string} category - Category name
     * @param {number} elapsed - Elapsed time in ms
     */
    recordTime(category, elapsed) {
        if (!this.categories[category]) {
            this.categories[category] = { label: category, elapsed: 0, count: 0 };
        }
        this.categories[category].elapsed += elapsed;
        this.categories[category].count++;

        // Track render times separately
        if (category === 'rendering') {
            this.renderTimes.push(elapsed);
            if (this.renderTimes.length > this.maxRenderHistory) {
                this.renderTimes.shift();
            }
        }
    }

    /**
     * Record feature usage
     * @param {string} feature - Feature name
     */
    recordFeature(feature) {
        if (this.featureUsage[feature] !== undefined) {
            this.featureUsage[feature]++;
        }
    }

    /**
     * Update feature usage counter
     * @param {string} feature - Feature name
     * @param {number} count - Count to add
     */
    updateFeatureUsage(feature, count) {
        if (this.featureUsage[feature] !== undefined) {
            this.featureUsage[feature] += count;
        }
    }

    /**
     * Record rendering stats
     * @param {number} pixelCount - Number of pixels rendered
     * @param {number} pathLength - Path length in steps
     */
    recordRenderingStats(pixelCount, pathLength) {
        this.categories.renderingPixelCount = pixelCount;
        this.categories.pathLength = pathLength;
    }

    /**
     * Start FPS monitoring
     */
    start() {
        this.memoryMonitor.start();
    }

    /**
     * Stop FPS monitoring
     */
    stop() {
        this.memoryMonitor.stop();
    }

    /**
     * Record a frame for FPS tracking
     */
    recordFrame() {
        this.fpsMonitor.recordFrame();
    }

    /**
     * Get all stats as a snapshot
     * @returns {object}
     */
    getSnapshot() {
        const memory = this.memoryMonitor.getCurrent();
        const avgMemory = this.memoryMonitor.getAverage();
        const fps = this.fpsMonitor.getFPS();
        const avgFPS = this.fpsMonitor.getAverageFPS();
        const fpsStatus = this.fpsMonitor.getStatus();

        // Calculate average times
        const avgRenderTime = this.renderTimes.length > 0
            ? this.renderTimes.reduce((a, b) => a + b, 0) / this.renderTimes.length
            : 0;

        // Get category averages
        const getCategoryAvg = (cat) => {
            if (!cat || cat.count === 0) {
                return 0;
            }
            return parseFloat((cat.elapsed / cat.count).toFixed(3));
        };

        return {
            timestamp: new Date().toISOString(),
            fps: {
                current: Math.round(fps * 100) / 100,
                average: Math.round(avgFPS * 100) / 100,
                min: Math.round(this.fpsMonitor.getMinFPS() * 100) / 100,
                max: Math.round(this.fpsMonitor.getMaxFPS() * 100) / 100,
                status: fpsStatus
            },
            memory: {
                current: memory,
                average: avgMemory,
                sampling: this.memoryMonitor.sampleCount
            },
            renderTimes: {
                average: parseFloat(avgRenderTime.toFixed(3)),
                min: this.renderTimes.length > 0
                    ? Math.min(...this.renderTimes).toFixed(3)
                    : '0',
                max: this.renderTimes.length > 0
                    ? Math.max(...this.renderTimes).toFixed(3)
                    : '0',
                count: this.renderTimes.length
            },
            categories: {
                rendering: getCategoryAvg(this.categories.rendering),
                calculation: getCategoryAvg(this.categories.calculation)
            },
            renderingStats: {
                pixelCount: this.categories.renderingPixelCount,
                pathLength: this.categories.pathLength
            },
            featureUsage: { ...this.featureUsage }
        };
    }

    /**
     * Generate performance report
     * @returns {object}
     */
    generateReport() {
        const snapshot = this.getSnapshot();

        // Generate recommendations based on stats
        const recommendations = [];

        // FPS recommendations
        if (snapshot.fps.average < 30) {
            recommendations.push({
                category: 'fps',
                severity: snapshot.fps.average < 15 ? 'high' : 'medium',
                message: 'Low average FPS detected. Consider reducing path complexity or enabling Web Worker.'
            });
        }

        // Memory recommendations
        if (snapshot.memory.current?.usagePercent > 80) {
            recommendations.push({
                category: 'memory',
                severity: 'high',
                message: 'High memory usage detected. Consider reducing path length or clearing old data.'
            });
        }

        // Render time recommendations
        if (parseFloat(snapshot.renderTimes.average) > 30) {
            recommendations.push({
                category: 'rendering',
                severity: 'high',
                message: 'Slow rendering detected. Consider simplifying visualizations.'
            });
        }

        // Feature usage insights
        if (snapshot.featureUsage.animations > 100) {
            recommendations.push({
                category: 'animations',
                severity: 'low',
                message: 'High animation usage detected. Consider using CSS transitions for simple animations.'
            });
        }

        // Path complexity insights
        if (snapshot.renderingStats.pathLength > 5000) {
            recommendations.push({
                category: 'path',
                severity: 'medium',
                message: `Large path length (${snapshot.renderingStats.pathLength}). Consider chunked rendering for paths > 10000 steps.`
            });
        }

        return {
            ...snapshot,
            reportGenerated: new Date().toISOString(),
            summary: this._generateSummary(snapshot),
            recommendations: recommendations
        };
    }

    /**
     * Generate summary text
     * @param {object} snapshot - Stats snapshot
     * @returns {string}
     */
    _generateSummary(snapshot) {
        const parts = [];

        // FPS summary
        const fpsStatus = snapshot.fps.status.toUpperCase();
        parts.push(`FPS: ${snapshot.fps.average} (${fpsStatus})`);

        // Memory summary
        if (snapshot.memory.current) {
            parts.push(`Memory: ${snapshot.memory.current.usedMB}/${snapshot.memory.current.totalMB} MB`);
        }

        // Render time summary
        parts.push(`Avg Render: ${snapshot.renderTimes.average}ms`);

        // Path summary
        parts.push(`Path: ${snapshot.renderingStats.pathLength} steps`);

        return parts.join(' | ');
    }

    /**
     * Export report to JSON
     * @returns {string}
     */
    exportToJSON() {
        const report = this.generateReport();
        return JSON.stringify(report, null, 2);
    }
}

// Export PerformanceStats as default for convenience
export default PerformanceStats;
