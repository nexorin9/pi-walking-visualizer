/**
 * Path Exporter Module
 * Provides functionality to export paths as PNG, SVG, and JSON
 */

/**
 * Export options configuration
 * @typedef {Object} ExportOptions
 * @property {number} scale - Export scale factor (default: 1)
 * @property {string} backgroundColor - Background color (default: '#ffffff')
 * @property {string} lineColor - Line color (default: '#3498db')
 * @property {number} lineWidth - Line width (default: 1)
 * @property {boolean} showStartPoint - Whether to show start point (default: true)
 */

/**
 * PathExporter class for exporting paths to various formats
 */
export class PathExporter {
  /**
   * @param {Object} options - Exporter options
   * @param {number} options.scale - Default scale factor (default: 1)
   * @param {string} options.backgroundColor - Default background color (default: '#ffffff')
   * @param {string} options.lineColor - Default line color (default: '#3498db')
   * @param {number} options.lineWidth - Default line width (default: 1)
   */
  constructor(options = {}) {
    this.options = {
      scale: options.scale ?? 1,
      backgroundColor: options.backgroundColor ?? '#ffffff',
      lineColor: options.lineColor ?? '#3498db',
      lineWidth: options.lineWidth ?? 1,
      showStartPoint: options.showStartPoint ?? true,
    };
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
   * Center the path and calculate transform
   * @param {Array} path - Path array to center
   * @param {number} canvasWidth - Canvas width (default: 800)
   * @param {number} canvasHeight - Canvas height (default: 600)
   * @returns {Object} Transform {offsetX, offsetY, scale}
   */
  centerPath(path, canvasWidth = 800, canvasHeight = 600) {
    if (path.length === 0) {return { offsetX: 0, offsetY: 0, scale: 1 };}

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    for (const point of path) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }

    const pathWidth = maxX - minX || 1;
    const pathHeight = maxY - minY || 1;

    const padding = 40;
    const availableWidth = canvasWidth - padding * 2;
    const availableHeight = canvasHeight - padding * 2;

    const scaleX = availableWidth / pathWidth;
    const scaleY = availableHeight / pathHeight;
    const scale = Math.min(scaleX, scaleY, 10);

    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;

    const offsetX = centerX - (minX + maxX) / 2 * scale;
    const offsetY = centerY - (minY + maxY) / 2 * scale;

    return { offsetX, offsetY, scale };
  }

  /**
   * Export path as PNG image
   * @param {Array} path - Path array [{x, y, angle, digit}, ...]
   * @param {string} filename - Filename for the exported image (default: 'pi-walking-path')
   * @param {Object} options - Export options
   * @param {number} options.width - Output width (default: 800)
   * @param {number} options.height - Output height (default: 600)
   * @param {number} options.scale - Export scale factor (default: window.devicePixelRatio)
   * @returns {string} Data URL of the exported image
   */
  exportToPNG(path, filename = 'pi-walking-path', options = {}) {
    if (!path || path.length < 2) {
      console.warn('Cannot export: path too short');
      return null;
    }

    const width = options.width ?? 800;
    const height = options.height ?? 600;
    const dpi = options.scale ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);

    // Create canvas with high resolution
    const canvas = document.createElement('canvas');
    canvas.width = width * dpi;
    canvas.height = height * dpi;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpi, dpi);

    // Fill background
    ctx.fillStyle = this.options.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    // Center path
    const transform = this.centerPath(path, width, height);

    // Draw path
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 1; i < path.length; i++) {
      const start = this.toCanvasCoords(path[i - 1], transform);
      const end = this.toCanvasCoords(path[i], transform);

      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = this.options.lineColor;
      ctx.lineWidth = this.options.lineWidth * transform.scale;
      ctx.stroke();
    }

    // Draw start point
    if (this.options.showStartPoint) {
      const startCoords = this.toCanvasCoords(path[0], transform);
      const radius = Math.max(3, 4 * transform.scale);

      ctx.beginPath();
      ctx.arc(startCoords.x, startCoords.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#2ecc71';
      ctx.fill();
    }

    // Trigger download
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    return canvas.toDataURL('image/png');
  }

  /**
   * Compress SVG string by removing whitespace and optimizing
   * @param {string} svg - SVG string to compress
   * @returns {string} Compressed SVG string
   */
  compressSVG(svg) {
    // Remove comments
    let compressed = svg.replace(/<!--[\s\S]*?-->/g, '');
    // Remove whitespace between tags
    compressed = compressed.replace(/>\s+</g, '><');
    // Remove whitespace before self-closing slash
    compressed = compressed.replace(/\s+\/>/g, '/>');
    // Remove unnecessary spaces in attributes
    compressed = compressed.replace(/\s+([\w:-]+)=/g, '$1=');
    // Convert to single line
    compressed = compressed.replace(/\s+/g, ' ').trim();
    return compressed;
  }

  /**
   * Optimize SVG path data for smaller file size
   * @param {string} pathData - Path data string
   * @returns {string} Optimized path data
   */
  optimizePathData(pathData) {
    // Remove unnecessary spaces
    return pathData.replace(/\s+/g, ' ').trim();
  }

  /**
   * Export path as SVG
   * @param {Array} path - Path array to export
   * @param {string} filename - Filename for the exported SVG (default: 'pi-walking-path')
   * @param {Object} options - Export options
   * @param {number} options.width - SVG width (default: 800)
   * @param {number} options.height - SVG height (default: 600)
   * @param {number} options.scale - Scale factor (default: 1)
   * @param {boolean} options.compress - Whether to compress SVG (default: false)
   * @param {boolean} options.chunked - Whether to use chunked export for long paths (default: false)
   * @param {number} options.chunkSize - Number of segments per chunk (default: 5000)
   * @param {boolean} options.useSVG2 - Whether to use SVG 2.0 features (default: true)
   * @returns {string|Array<string>} SVG data URL or array of URLs for chunked export
   */
  exportToSVG(path, filename = 'pi-walking-path', options = {}) {
    if (!path || path.length < 2) {
      console.warn('Cannot export: path too short');
      return null;
    }

    const width = options.width ?? 800;
    const height = options.height ?? 600;
    const compress = options.compress ?? false;
    const useChunked = options.chunked ?? false;
    const chunkSize = options.chunkSize ?? 5000;
    const useSVG2 = options.useSVG2 ?? true;

    const transform = this.centerPath(path, width, height);

    // Calculate viewBox
    const points = path.map(p => this.toCanvasCoords(p, transform));
    const minX = Math.min(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxX = Math.max(...points.map(p => p.x));
    const maxY = Math.max(...points.map(p => p.y));

    const viewBoxX = minX - 10;
    const viewBoxY = minY - 10;
    const viewBoxWidth = maxX - minX + 20;
    const viewBoxHeight = maxY - minY + 20;

    // Get start point coordinates
    const startCoords = this.toCanvasCoords(path[0], transform);

    /**
     * Create a single SVG element
     * @param {string} pathData - Path data string
     * @param {number} chunkIndex - Chunk index (for chunked export)
     * @returns {string} SVG string
     */
    const createSVG = (pathData, chunkIndex = null) => {
      // Build SVG elements
      const rect = `<rect x="${viewBoxX}" y="${viewBoxY}" width="${viewBoxWidth}" height="${viewBoxHeight}" fill="${this.options.backgroundColor}"/>`;
      const path = `<path d="M ${startCoords.x.toFixed(2)} ${startCoords.y.toFixed(2)} ${pathData}"
              fill="none"
              stroke="${this.options.lineColor}"
              stroke-width="${this.options.lineWidth * transform.scale}"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-opacity="0.8"/>`;
      const circle = `<circle cx="${startCoords.x.toFixed(2)}" cy="${startCoords.y.toFixed(2)}" r="${Math.max(3, 4 * transform.scale)}" fill="#2ecc71"/>`;

      // SVG 2.0 features support
      let svgContent = '';
      if (useSVG2) {
        // SVG 2.0: Use scribble pattern for start point indication
        svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg"
           xmlns:xlink="http://www.w3.org/1999/xlink"
           width="${width}"
           height="${height}"
           viewBox="${viewBoxX} ${viewBoxY} ${viewBoxWidth} ${viewBoxHeight}"
           version="2.0"
           class="pi-walking-path"
           data-path-length="${path.length}">
        ${rect}
        <defs>
          <pattern id="startPointPattern" x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="4" height="4" fill="#2ecc71" opacity="0.3"/>
          </pattern>
        </defs>
        ${path}
        <circle cx="${startCoords.x.toFixed(2)}" cy="${startCoords.y.toFixed(2)}" r="${Math.max(3, 4 * transform.scale)}" fill="#2ecc71" class="start-point"/>
      </svg>`;
      } else {
        // SVG 1.1 fallback
        svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg"
           width="${width}"
           height="${height}"
           viewBox="${viewBoxX} ${viewBoxY} ${viewBoxWidth} ${viewBoxHeight}">
        ${rect}
        ${path}
        ${circle}
      </svg>`;
      }

      // Add chunk info for chunked export
      if (chunkIndex !== null) {
        svgContent = svgContent.replace(
          '<svg',
          `<svg data-chunk="${chunkIndex}" data-total-chunks="${Math.ceil((path.length - 1) / chunkSize)}"`
        );
      }

      // Compress if requested
      if (compress) {
        return this.compressSVG(svgContent);
      }

      return svgContent.trim();
    };

    // Check if we need chunked export (more than chunkSize segments)
    const totalSegments = path.length - 1;
    const needsChunking = useChunked && totalSegments > chunkSize;

    if (needsChunking) {
      // Chunked export - split the path into multiple SVG files
      const chunkUrls = [];
      const numChunks = Math.ceil(totalSegments / chunkSize);

      for (let i = 0; i < numChunks; i++) {
        const startIdx = i * chunkSize;
        const endIdx = Math.min(startIdx + chunkSize, totalSegments);

        // Build path data for this chunk
        let chunkPathData = '';
        for (let j = startIdx + 1; j <= endIdx; j++) {
          const end = this.toCanvasCoords(path[j], transform);
          chunkPathData += `L ${end.x.toFixed(2)} ${end.y.toFixed(2)} `;
        }

        // For first chunk, start from beginning; for others, start from last point of previous chunk
        if (i === 0) {
          chunkPathData = `M ${startCoords.x.toFixed(2)} ${startCoords.y.toFixed(2)} ${chunkPathData}`;
        } else {
          const prevEnd = this.toCanvasCoords(path[startIdx], transform);
          chunkPathData = `M ${prevEnd.x.toFixed(2)} ${prevEnd.y.toFixed(2)} ${chunkPathData}`;
        }

        const svg = createSVG(chunkPathData, i);
        const blob = new Blob([svg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        chunkUrls.push(url);

        // Trigger download for each chunk
        const link = document.createElement('a');
        link.download = `${filename}-chunk-${i + 1}-of-${numChunks}.svg`;
        link.href = url;
        link.click();

        URL.revokeObjectURL(url);
      }

      return chunkUrls;
    } else {
      // Single SVG export
      // Build SVG path data
      let pathData = '';
      for (let i = 1; i < path.length; i++) {
        const end = this.toCanvasCoords(path[i], transform);
        pathData += `L ${end.x.toFixed(2)} ${end.y.toFixed(2)} `;
      }

      const svg = createSVG(pathData);

      // Trigger download
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `${filename}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);

      return url;
    }
  }

  /**
   * Export path as a ZIP archive containing multiple SVG chunks
   * @param {Array} path - Path array to export
   * @param {string} filename - Base filename (default: 'pi-walking-path')
   * @param {Object} options - Export options
   * @param {number} options.chunkSize - Number of segments per chunk (default: 5000)
   * @param {boolean} options.compress - Whether to compress chunks (default: true)
   * @returns {string} ZIP file data URL
   */
  exportToZIP(path, filename = 'pi-walking-path', options = {}) {
    // This method would require a ZIP library
    // For now, we return an array of chunked SVG URLs
    return this.exportToSVG(path, filename, {
      ...options,
      chunked: true,
      compress: options.compress ?? true,
    });
  }

  /**
   * Generate animated SVG with smooth drawing effect
   * @param {Array} path - Path array to export
   * @param {string} filename - Filename (default: 'pi-walking-path-anim')
   * @param {Object} options - Animation options
   * @param {number} options.duration - Animation duration in seconds (default: 30)
   * @param {boolean} options.loop - Whether to loop animation (default: true)
   * @returns {string} Animated SVG data URL
   */
  exportToAnimatedSVG(path, filename = 'pi-walking-path-anim', options = {}) {
    if (!path || path.length < 2) {
      console.warn('Cannot export: path too short');
      return null;
    }

    const duration = options.duration ?? 30;
    const loop = options.loop ?? true;

    const width = options.width ?? 800;
    const height = options.height ?? 600;

    const transform = this.centerPath(path, width, height);
    const startCoords = this.toCanvasCoords(path[0], transform);

    // Calculate total segments for timing
    const totalSegments = path.length - 1;

    // Build SVG path data
    let pathData = '';
    for (let i = 1; i < path.length; i++) {
      const end = this.toCanvasCoords(path[i], transform);
      pathData += `L ${end.x.toFixed(2)} ${end.y.toFixed(2)} `;
    }

    // Calculate total path length for stroke-dasharray animation
    // For simplicity, we approximate with number of segments
    const totalLength = totalSegments;

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg"
     xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${width}"
     height="${height}"
     viewBox="0 0 ${width} ${height}"
     version="2.0">
  <rect width="100%" height="100%" fill="${this.options.backgroundColor}"/>
  <defs>
    <style>
      .path-segment {
        fill: none;
        stroke: ${this.options.lineColor};
        stroke-width: ${this.options.lineWidth * transform.scale};
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-dasharray: ${totalLength};
        stroke-dashoffset: ${totalLength};
        animation: draw ${duration}s linear ${loop ? 'infinite' : 'none'};
      }
      @keyframes draw {
        to {
          stroke-dashoffset: 0;
        }
      }
    </style>
  </defs>
  <g id="path-container">
    <path d="M ${startCoords.x.toFixed(2)} ${startCoords.y.toFixed(2)} ${pathData}"
          class="path-segment"/>
    <circle cx="${startCoords.x.toFixed(2)}" cy="${startCoords.y.toFixed(2)}" r="${Math.max(3, 4 * transform.scale)}" fill="#2ecc71" class="start-point"/>
  </g>
</svg>
    `.trim();

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${filename}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);

    return url;
  }

  /**
   * Export path as JSON data
   * @param {Array} path - Path array to export
   * @param {string} filename - Filename for the exported JSON (default: 'pi-walking-path')
   * @param {Object} options - Export options
   * @param {boolean} options.compress - Whether to compress JSON (default: false)
   * @returns {string} JSON data URL
   */
  exportToJSON(path, filename = 'pi-walking-path', options = {}) {
    if (!path || path.length < 2) {
      console.warn('Cannot export: path too short');
      return null;
    }

    const compress = options.compress ?? false;

    // Create export data
    const exportData = {
      metadata: {
        version: '1.0',
        timestamp: new Date().toISOString(),
        pathLength: path.length,
        source: 'Pi Walking Visualizer',
      },
      path: path,
      statistics: null, // Can be added later if analyzer is available
    };

    // Trigger download
    const jsonString = compress
      ? JSON.stringify(exportData)
      : JSON.stringify(exportData, null, 2);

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
   * Get path statistics for export
   * @param {Array} path - Path array
   * @returns {Object} Path statistics
   */
  getPathStats(path) {
    if (!path || path.length === 0) {return null;}

    let maxDistance = 0;
    let pathLength = 0;
    const digitCounts = new Array(10).fill(0);

    for (let i = 1; i < path.length; i++) {
      const prev = path[i - 1];
      const curr = path[i];
      pathLength += Math.sqrt((curr.x - prev.x) ** 2 + (curr.y - prev.y) ** 2);

      const distFromOrigin = Math.sqrt(curr.x ** 2 + curr.y ** 2);
      if (distFromOrigin > maxDistance) {
        maxDistance = distFromOrigin;
      }

      if (curr.digit !== null && curr.digit !== undefined) {
        digitCounts[curr.digit]++;
      }
    }

    return {
      pathLength: pathLength.toFixed(2),
      maxDistance: maxDistance.toFixed(2),
      endPointDistance: Math.sqrt(path[path.length - 1].x ** 2 + path[path.length - 1].y ** 2).toFixed(2),
      digitDistribution: digitCounts,
    };
  }

  /**
   * Export multiple paths for comparison
   * @param {Array} paths - Array of path arrays
   * @param {Array} colors - Array of colors for each path
   * @param {string} filename - Filename for the exported image
   * @param {Object} options - Export options
   * @returns {string} Data URL of the exported image
   */
  exportMultipleToPNG(paths, colors, filename = 'pi-walking-comparison', options = {}) {
    if (!paths || paths.length === 0) {
      console.warn('Cannot export: no paths');
      return null;
    }

    const width = options.width ?? 800;
    const height = options.height ?? 600;
    const dpi = options.scale ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);

    const canvas = document.createElement('canvas');
    canvas.width = width * dpi;
    canvas.height = height * dpi;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpi, dpi);

    // Fill background
    ctx.fillStyle = this.options.backgroundColor;
    ctx.fillRect(0, 0, width, height);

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

    const padding = 40;
    const availableWidth = width - padding * 2;
    const availableHeight = height - padding * 2;

    const scale = Math.min(availableWidth / pathWidth, availableHeight / pathHeight, 10);
    const offsetX = width / 2 - (minX + maxX) / 2 * scale;
    const offsetY = height / 2 - (minY + maxY) / 2 * scale;

    const transform = { offsetX, offsetY, scale };

    // Draw each path
    for (let i = 0; i < paths.length; i++) {
      const path = paths[i];
      if (!path || path.length < 2) {continue;}

      const color = colors?.[i] || this.options.lineColor;

      ctx.strokeStyle = color;
      ctx.lineWidth = this.options.lineWidth * scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let j = 1; j < path.length; j++) {
        const start = this.toCanvasCoords(path[j - 1], transform);
        const end = this.toCanvasCoords(path[j], transform);

        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }

      // Draw start point
      if (this.options.showStartPoint) {
        const coords = this.toCanvasCoords(path[0], transform);
        const radius = Math.max(3, 4 * scale);

        ctx.beginPath();
        ctx.arc(coords.x, coords.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }

    // Trigger download
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    return canvas.toDataURL('image/png');
  }
}

/**
 * Create a PathExporter instance
 * @param {Object} options - Exporter options
 * @returns {PathExporter} Exporter instance
 */
export function createExporter(options = {}) {
  return new PathExporter(options);
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingExporter = {
    PathExporter,
    createExporter,
  };
}
