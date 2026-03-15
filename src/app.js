/**
 * Pi Walking Visualizer Application
 * Main entry point that integrates all modules
 */

import { getConstantDigits } from './constants.js';
import { createMapper } from './mapper.js';
import { Walker } from './walker.js';
import { Renderer } from './renderer.js';
import { Comparer } from './comparer.js';
import { createAnalyzer } from './analyzer.js';
import { createExporter } from './exporter.js';
import { createConfigManager, ConfigUI, DEFAULT_CONFIG } from './config.js';
import { createReplayer, createFileLoader } from './replayer.js';
import { AudioPlayer, generatePathAudio, exportPathToAudio } from './audio.js';
import { PerformanceStats } from './stats.js';
import { createCustomDigitsManager, loadDigitsFromFile, parseDigitSequence } from './custom-input.js';
import { AnimationManager } from './animations.js';

// State
let currentPath = [];
let currentPath2 = [];
let currentWalker = null;
let currentWalker2 = null;
let isAnimating = false;

// History for undo/redo functionality
const MAX_HISTORY_SIZE = 50;
let pathHistory = [];
let pathHistoryIndex = -1;

// Current theme
let currentTheme = 'light';

// Performance stats instance
const performanceStats = new PerformanceStats();

// Config manager instance
const configManager = createConfigManager({
  storageKey: 'piWalkingConfig',
});

// DOM Elements
const canvas = document.getElementById('visualizer-canvas');
const constantSelect = document.getElementById('constant-select');
const mapperSelect = document.getElementById('mapper-select');
const mapper2Select = document.getElementById('mapper2-select');
const stepSlider = document.getElementById('step-slider');
const stepValue = document.getElementById('step-value');
const step2Slider = document.getElementById('step2-slider');
const step2Value = document.getElementById('step2-value');
const speedSlider = document.getElementById('speed-slider');
const speedValue = document.getElementById('speed-value');
const speed2Slider = document.getElementById('speed2-slider');
const speed2Value = document.getElementById('speed2-value');
const colorPicker = document.getElementById('color-picker');
const color2Picker = document.getElementById('color2-picker');
const bgColorPicker = document.getElementById('bg-color-picker');
const generateBtn = document.getElementById('generate-btn');
const generateCompareBtn = document.getElementById('generate-compare-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const compareModeCheckbox = document.getElementById('compare-mode-checkbox');
const syncViewCheckbox = document.getElementById('sync-view-checkbox');
const comparisonModeSelect = document.getElementById('comparison-mode');
const switchViewBtn = document.getElementById('switch-view-btn');
const helpBtn = document.getElementById('help-btn');
const helpModal = document.getElementById('help-modal');
const closeBtn = document.querySelector('.close-btn');

// Export buttons
const exportPngBtn = document.getElementById('export-png-btn');
const exportSvgBtn = document.getElementById('export-svg-btn');
const exportSvgChunkedBtn = document.getElementById('export-svg-chunked-btn');
const exportSvgAnimatedBtn = document.getElementById('export-svg-animated-btn');
const exportJsonBtn = document.getElementById('export-json-btn');
const compressJsonCheckbox = document.getElementById('compress-json-checkbox');
const compressSvgCheckbox = document.getElementById('compress-svg-checkbox');
const svgChunkSizeSlider = document.getElementById('svg-chunk-size');
const svgChunkSizeValue = document.getElementById('svg-chunk-size-value');
const useSvg2Checkbox = document.getElementById('use-svg2-checkbox');
const zoomResetBtn = document.getElementById('zoom-reset-btn');

// Config buttons
const saveConfigBtn = document.getElementById('save-config-btn');
const loadConfigBtn = document.getElementById('load-config-btn');
const exportConfigBtn = document.getElementById('export-config-btn');
const importConfigBtn = document.getElementById('import-config-btn');
const resetConfigBtn = document.getElementById('reset-config-btn');

// Replay controls
const loadPathBtn = document.getElementById('load-path-btn');
const exportReplayBtn = document.getElementById('export-replay-btn');
const pathFileInput = document.getElementById('path-file-input');
const replaySpeedSlider = document.getElementById('replaySpeed-slider');
const replaySpeedValue = document.getElementById('replay-speed-value');
const replayStepSlider = document.getElementById('replayStep-slider');
const replayStepValue = document.getElementById('replay-step-value');
const replayTotalValue = document.getElementById('replay-total-value');
const replayPauseBtn = document.getElementById('replay-pause-btn');
const replayResumeBtn = document.getElementById('replay-resume-btn');
const replaySingleStepBtn = document.getElementById('replay-single-step-btn');
const replayStopBtn = document.getElementById('replay-stop-btn');
const replayResetBtn = document.getElementById('replay-reset-btn');
const replayProgress = document.getElementById('replay-progress');
const replayControls = document.querySelector('.replay-controls');

// Audio controls DOM elements
const audioEnableCheckbox = document.getElementById('audio-enable-checkbox');
const waveformSelect = document.getElementById('waveform-select');
const waveformValue = document.getElementById('waveform-value');
const baseFrequencySlider = document.getElementById('base-frequency-slider');
const baseFrequencyValue = document.getElementById('base-frequency-value');
const frequencyRangeSlider = document.getElementById('frequency-range-slider');
const frequencyRangeValue = document.getElementById('frequency-range-value');
const noteDurationSlider = document.getElementById('note-duration-slider');
const noteDurationValue = document.getElementById('note-duration-value');
const volumeSlider = document.getElementById('volume-slider');
const volumeValue = document.getElementById('volume-value');
const tempoSlider = document.getElementById('tempo-slider');
const tempoValue = document.getElementById('tempo-value');
const generateSoundBtn = document.getElementById('generate-sound-btn');
const playSoundBtn = document.getElementById('play-sound-btn');
const pauseSoundBtn = document.getElementById('pause-sound-btn');
const stopSoundBtn = document.getElementById('stop-sound-btn');
const exportAudioBtn = document.getElementById('export-audio-btn');
const audioDuration = document.getElementById('audio-duration');
const audioDigitCount = document.getElementById('audio-digit-count');

// Animation effects DOM elements
const fadeoutEnableCheckbox = document.getElementById('fadeout-enable-checkbox');
const fadeoutOptions = document.getElementById('fadeout-options');
const fadeoutTrailSlider = document.getElementById('fadeout-trail-slider');
const fadeoutTrailValue = document.getElementById('fadeout-trail-value');
const fadeoutFadeSlider = document.getElementById('fadeout-fade-slider');
const fadeoutFadeValue = document.getElementById('fadeout-fade-value');
const particleEnableCheckbox = document.getElementById('particle-enable-checkbox');
const particleOptions = document.getElementById('particle-options');
const particleCountSlider = document.getElementById('particle-count-slider');
const particleCountValue = document.getElementById('particle-count-value');
const particleSizeSlider = document.getElementById('particle-size-slider');
const particleSizeValue = document.getElementById('particle-size-value');
const particleSpeedSlider = document.getElementById('particle-speed-slider');
const particleSpeedValue = document.getElementById('particle-speed-value');
const glowEnableCheckbox = document.getElementById('glow-enable-checkbox');
const glowOptions = document.getElementById('glow-options');
const glowColorPicker = document.getElementById('glow-color-picker');
const glowBlurSlider = document.getElementById('glow-blur-slider');
const glowBlurValue = document.getElementById('glow-blur-value');
const glowIntensitySlider = document.getElementById('glow-intensity-slider');
const glowIntensityValue = document.getElementById('glow-intensity-value');
const glowPulseSlider = document.getElementById('glow-pulse-slider');
const glowPulseValue = document.getElementById('glow-pulse-value');
const previewFadeoutBtn = document.getElementById('preview-fadeout-btn');
const previewParticleBtn = document.getElementById('preview-particle-btn');
const previewGlowBtn = document.getElementById('preview-glow-btn');
const resetEffectsBtn = document.getElementById('reset-effects-btn');

// Performance monitoring DOM elements
const perfFps = document.getElementById('perf-fps');
const perfFpsAvg = document.getElementById('perf-fps-avg');
const perfFpsMin = document.getElementById('perf-fps-min');
const perfFpsMax = document.getElementById('perf-fps-max');
const perfMemory = document.getElementById('perf-memory');
const perfRenderTime = document.getElementById('perf-render-time');
const perfFpsStatus = document.getElementById('perf-fps-status');
const perfRecommendation = document.getElementById('perf-recommendation');
const perfRenderCount = document.getElementById('perf-render-count');
const perfExportBtn = document.getElementById('perf-export-btn');
const perfResetBtn = document.getElementById('perf-reset-btn');

// Custom input controls DOM elements
const toggleCustomInputBtn = document.getElementById('toggle-custom-input-btn');
const customInputContainer = document.getElementById('custom-input-container');
const customDigitsInput = document.getElementById('custom-digits-input');
const customDigitsFileBtn = document.getElementById('custom-digits-file-btn');
const customDigitsFileInput = document.getElementById('custom-digits-file-input');
const customDigitsLoadBtn = document.getElementById('custom-digits-load-btn');
const customDigitsSaveBtn = document.getElementById('custom-digits-save-btn');
const customDigitsClearBtn = document.getElementById('custom-digits-clear-btn');
const customInputSavedList = document.getElementById('custom-input-saved-list');
const customInputRefreshBtn = document.getElementById('custom-input-refresh-btn');

// Comparison tracking
let currentComparisonConfig = null;

// Renderer instance
const renderer = new Renderer(canvas, {
  stepSize: 2,
  lineColor: colorPicker.value,
  backgroundColor: bgColorPicker.value,
  showStartPoint: true,
  lineWidth: 1,
});

// Animation manager instance for special effects
const animationManager = new AnimationManager(renderer);

// Comparer instance for path comparison
const comparer = new Comparer({ renderer });

// Analyzer instance for path statistics
const analyzer = createAnalyzer();

// Exporter instance for path export
const exporter = createExporter({
  lineColor: colorPicker.value,
  backgroundColor: bgColorPicker.value,
  lineWidth: 1,
  showStartPoint: true,
});

// Replayer instance for path replay
const replayer = createReplayer({
  renderer: renderer,
  onStep: (info) => {
    // Update replay slider during replay
    if (replayStepSlider) {
      replayStepSlider.value = info.currentIndex;
      replayStepValue.textContent = info.currentIndex;
      replayProgress.textContent = ((info.progress * 100)).toFixed(1) + '%';
    }
  },
  onComplete: (info) => {
    // Replay complete
    replayPauseBtn.disabled = true;
    replayResumeBtn.disabled = true;
    replayStopBtn.disabled = true;
    if (replayStepSlider) {
      replayStepSlider.value = info.path.length - 1;
      replayTotalValue.textContent = info.path.length - 1;
    }
  },
});

// Audio player instance
const audioPlayer = new AudioPlayer();

// Current audio analysis data
let currentAudioData = null;

// File loader instance
const fileLoader = createFileLoader({
  onLoad: (data) => {
    try {
      const result = replayer.loadPathData(data);
      // Render the full loaded path
      renderer.drawPath(result.path, {
        color: colorPicker.value,
        backgroundColor: bgColorPicker.value,
      });
      // Update UI
      enableReplayControls(true);
      replayTotalValue.textContent = result.path.length - 1;
      replayStepSlider.max = result.path.length - 1;
      replayStepValue.textContent = '0';
      replayProgress.textContent = '0%';
      // Generate statistics for loaded path
      updateStats(result.path);
    } catch (err) {
      alert(`加载路径数据失败：${err.message}`);
    }
  },
  onError: (err) => {
    alert(`文件加载失败：${err.message}`);
  },
});

// Custom digits manager instance
const customDigitsManager = createCustomDigitsManager({
  storageKey: 'piWalkingCustomDigits',
});

// Initialize
function init() {
  // Load saved configuration
  const savedConfig = configManager.loadConfig();
  ConfigUI.applyConfig(savedConfig);

  // Load animation effects config
  loadAnimationEffectsConfig();

  updateStepValue();
  updateSpeedValue();
  updateStep2Value();
  updateSpeed2Value();
  updateSvgChunkSizeValue();

  // Initialize performance stats
  performanceStats.start();

  // Add event listeners
  stepSlider.addEventListener('input', updateStepValue);
  speedSlider.addEventListener('input', updateSpeedValue);
  step2Slider.addEventListener('input', updateStep2Value);
  speed2Slider.addEventListener('input', updateSpeed2Value);
  svgChunkSizeSlider.addEventListener('input', updateSvgChunkSizeValue);
  colorPicker.addEventListener('input', (e) => {
    renderer.options.lineColor = e.target.value;
    if (!isAnimating && currentPath.length > 0) {
      renderCurrentPath();
    }
  });
  color2Picker.addEventListener('input', () => {
    if (!isAnimating && currentPath2.length > 0) {
      renderCurrentPath();
    }
  });
  bgColorPicker.addEventListener('input', (e) => {
    renderer.options.backgroundColor = e.target.value;
    if (!isAnimating && (currentPath.length > 0 || currentPath2.length > 0)) {
      renderCurrentPath();
    }
  });

  generateBtn.addEventListener('click', () => {
    generatePath();
    saveCurrentConfig();
  });
  generateCompareBtn.addEventListener('click', () => {
    generateComparison();
    saveCurrentConfig();
  });
  pauseBtn.addEventListener('click', togglePause);
  resetBtn.addEventListener('click', () => {
    resetPath();
    configManager.clearConfig();
  });
  helpBtn.addEventListener('click', () => helpModal.classList.add('active'));
  closeBtn.addEventListener('click', () => helpModal.classList.remove('active'));
  compareModeCheckbox.addEventListener('change', () => {
    renderCurrentPath();
    saveCurrentConfig();
  });
  syncViewCheckbox.addEventListener('change', (e) => {
    comparer.configure({ syncView: e.target.checked });
    saveCurrentConfig();
  });
  comparisonModeSelect.addEventListener('change', (e) => {
    comparer.setMode(e.target.value);
    renderCurrentPath();
    saveCurrentConfig();
  });
  switchViewBtn.addEventListener('click', () => {
    switchComparisonView();
    saveCurrentConfig();
  });
  exportPngBtn.addEventListener('click', handleExportPNG);
  exportSvgBtn.addEventListener('click', handleExportSVG);
  exportSvgChunkedBtn.addEventListener('click', handleExportSVGChunked);
  exportSvgAnimatedBtn.addEventListener('click', handleExportSVGAnimated);
  // Theme select
  const themeSelect = document.getElementById('theme-select');
  exportJsonBtn.addEventListener('click', handleExportJSON);
  themeSelect.addEventListener('change', (e) => {
    setTheme(e.target.value);
    saveCurrentConfig();
  });

  // Zoom reset button
  zoomResetBtn.addEventListener('click', () => {
    renderer.resetZoom();
  });

  // Undo/Redo buttons
  const undoBtn = document.getElementById('undo-btn');
  const redoBtn = document.getElementById('redo-btn');
  undoBtn.addEventListener('click', () => {
    undoPath();
    saveCurrentConfig();
  });
  redoBtn.addEventListener('click', () => {
    redoPath();
    saveCurrentConfig();
  });

  // Config buttons event listeners
  saveConfigBtn.addEventListener('click', () => {
    const config = ConfigUI.getCurrentConfig();
    configManager.saveConfig(config);
    alert('配置已保存！');
  });
  loadConfigBtn.addEventListener('click', () => {
    const config = configManager.loadConfig();
    ConfigUI.applyConfig(config);
    // Re-render path with loaded config
    if (currentPath.length > 0) {
      renderCurrentPath();
    }
    alert('配置已加载！');
  });
  exportConfigBtn.addEventListener('click', () => {
    const config = ConfigUI.getCurrentConfig();
    configManager.exportConfig(config);
  });
  importConfigBtn.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) {return;}

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const config = configManager.importConfig(event.target.result);
          ConfigUI.applyConfig(config);
          // Re-render path with loaded config
          if (currentPath.length > 0) {
            renderCurrentPath();
          }
          alert('配置已导入！');
        } catch (err) {
          alert(`导入失败：${err.message}`);
        }
      };
      reader.readAsText(file);
    });
    input.click();
  });
  resetConfigBtn.addEventListener('click', () => {
    if (confirm('确定要恢复默认配置吗？当前配置将被覆盖。')) {
      configManager.clearConfig();
      ConfigUI.applyConfig(DEFAULT_CONFIG);
      // Re-render path with default config
      if (currentPath.length > 0) {
        renderCurrentPath();
      }
      alert('配置已重置！');
    }
  });

  // Close modal when clicking outside
  helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) {
      helpModal.classList.remove('active');
    }
  });

  // Handle window resize
  window.addEventListener('resize', () => {
    renderer.resize();
    if (!isAnimating && (currentPath.length > 0 || currentPath2.length > 0)) {
      renderCurrentPath();
    }
  });

  // Initial path generation
  generatePath();

  // Initialize theme
  initTheme();
  themeSelect.value = currentTheme;

  // ==================== Audio Controls Event Listeners ====================

  // Audio enable checkbox
  audioEnableCheckbox.addEventListener('change', (e) => {
    if (e.target.checked) {
      audioPlayer.init();
    }
  });

  // Waveform select
  waveformSelect.addEventListener('change', (e) => {
    waveformValue.textContent = e.target.value;
    audioPlayer.config.waveform = e.target.value;
  });

  // Base frequency slider
  baseFrequencySlider.addEventListener('input', () => {
    baseFrequencyValue.textContent = baseFrequencySlider.value;
  });

  // Frequency range slider
  frequencyRangeSlider.addEventListener('input', () => {
    frequencyRangeValue.textContent = frequencyRangeSlider.value;
  });

  // Note duration slider
  noteDurationSlider.addEventListener('input', () => {
    noteDurationValue.textContent = noteDurationSlider.value;
  });

  // Volume slider
  volumeSlider.addEventListener('input', () => {
    volumeValue.textContent = volumeSlider.value;
  });

  // Tempo slider
  tempoSlider.addEventListener('input', () => {
    tempoValue.textContent = tempoSlider.value;
  });

  // Generate sound button
  generateSoundBtn.addEventListener('click', () => {
    generateSound();
  });

  // Play sound button
  playSoundBtn.addEventListener('click', () => {
    playSound();
  });

  // Pause sound button
  pauseSoundBtn.addEventListener('click', () => {
    pauseSound();
  });

  // Stop sound button
  stopSoundBtn.addEventListener('click', () => {
    stopSound();
  });

  // Export audio button
  exportAudioBtn.addEventListener('click', () => {
    exportAudio();
  });

  // ==================== Animation Effects Event Listeners ====================

  // Fade-out enable checkbox
  fadeoutEnableCheckbox.addEventListener('change', (e) => {
    fadeoutOptions.style.display = e.target.checked ? 'block' : 'none';
    saveCurrentConfig();
  });

  // Fade-out trail slider
  fadeoutTrailSlider.addEventListener('input', () => {
    fadeoutTrailValue.textContent = fadeoutTrailSlider.value;
    saveCurrentConfig();
  });

  // Fade-out fade slider
  fadeoutFadeSlider.addEventListener('input', () => {
    fadeoutFadeValue.textContent = parseFloat(fadeoutFadeSlider.value).toFixed(2);
    saveCurrentConfig();
  });

  // Particle trail enable checkbox
  particleEnableCheckbox.addEventListener('change', (e) => {
    particleOptions.style.display = e.target.checked ? 'block' : 'none';
    saveCurrentConfig();
  });

  // Particle count slider
  particleCountSlider.addEventListener('input', () => {
    particleCountValue.textContent = particleCountSlider.value;
    saveCurrentConfig();
  });

  // Particle size slider
  particleSizeSlider.addEventListener('input', () => {
    particleSizeValue.textContent = particleSizeSlider.value;
    saveCurrentConfig();
  });

  // Particle speed slider
  particleSpeedSlider.addEventListener('input', () => {
    particleSpeedValue.textContent = particleSpeedSlider.value;
    saveCurrentConfig();
  });

  // Glow enable checkbox
  glowEnableCheckbox.addEventListener('change', (e) => {
    glowOptions.style.display = e.target.checked ? 'block' : 'none';
    saveCurrentConfig();
  });

  // Glow color picker
  glowColorPicker.addEventListener('input', () => {
    saveCurrentConfig();
  });

  // Glow blur slider
  glowBlurSlider.addEventListener('input', () => {
    glowBlurValue.textContent = glowBlurSlider.value;
    saveCurrentConfig();
  });

  // Glow intensity slider
  glowIntensitySlider.addEventListener('input', () => {
    glowIntensityValue.textContent = parseFloat(glowIntensitySlider.value).toFixed(1);
    saveCurrentConfig();
  });

  // Glow pulse slider
  glowPulseSlider.addEventListener('input', () => {
    glowPulseValue.textContent = parseFloat(glowPulseSlider.value).toFixed(1);
    saveCurrentConfig();
  });

  // Preview buttons
  previewFadeoutBtn.addEventListener('click', () => {
    applyAnimationEffect('fadeInOut');
    generatePath();
  });

  previewParticleBtn.addEventListener('click', () => {
    applyAnimationEffect('particleTrail');
    generatePath();
  });

  previewGlowBtn.addEventListener('click', () => {
    applyAnimationEffect('glow');
    generatePath();
  });

  // Reset effects button
  resetEffectsBtn.addEventListener('click', () => {
    resetAnimationEffects();
  });

  // ==================== Replay Controls Event Listeners ====================

  // Load path button - triggers hidden file input
  loadPathBtn.addEventListener('click', () => {
    pathFileInput.click();
  });

  // Hidden file input change handler
  pathFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) {
      fileLoader.loadFile(file);
    }
    // Reset the input so the same file can be selected again
    event.target.value = '';
  });

  // Export replay button
  exportReplayBtn.addEventListener('click', () => {
    if (currentPath.length > 0) {
      replayer.exportReplayData(`pi-walking-path-${Date.now()}`);
    } else {
      alert('没有可导出的路径数据。请先生成路径。');
    }
  });

  // Replay speed slider
  replaySpeedSlider.addEventListener('input', () => {
    replaySpeedValue.textContent = replaySpeedSlider.value;
  });

  // Replay step slider (manual navigation)
  replayStepSlider.addEventListener('input', () => {
    if (replayer.path && replayer.path.length > 0) {
      const step = parseInt(replayStepSlider.value, 10);
      replayer.jumpToStep(step);
      replayStepValue.textContent = step;
      replayProgress.textContent = (((step / (replayer.path.length - 1)) * 100)).toFixed(1) + '%';
    }
  });

  // Replay pause button
  replayPauseBtn.addEventListener('click', () => {
    if (replayer.pauseReplay()) {
      replayPauseBtn.disabled = true;
      replayResumeBtn.disabled = false;
    }
  });

  // Replay resume button
  replayResumeBtn.addEventListener('click', () => {
    replayer.resumeReplay({
      color: colorPicker.value,
      backgroundColor: bgColorPicker.value,
      speed: parseInt(replaySpeedSlider.value, 10),
    });
    replayPauseBtn.disabled = false;
    replayResumeBtn.disabled = true;
  });

  // Replay single step button
  replaySingleStepBtn.addEventListener('click', () => {
    if (!replayer.path || replayer.path.length === 0) {return;}

    replayer.stopReplay();
    const currentStep = replayer.currentIndex;
    if (currentStep < replayer.path.length - 1) {
      const newStep = currentStep + 1;
      replayer.jumpToStep(newStep);
      replayStepSlider.value = newStep;
      replayStepValue.textContent = newStep;
      replayProgress.textContent = (((newStep / (replayer.path.length - 1)) * 100)).toFixed(1) + '%';
    }
  });

  // Replay stop button
  replayStopBtn.addEventListener('click', () => {
    replayer.stopReplay();
    disableReplayControls();
  });

  // Replay reset button
  replayResetBtn.addEventListener('click', () => {
    replayer.resetReplay();
    if (currentPath.length > 0) {
      renderer.drawPath(currentPath.slice(0, 1), {
        color: colorPicker.value,
        backgroundColor: bgColorPicker.value,
      });
    }
    replayStepSlider.value = 0;
    replayStepValue.textContent = '0';
    replayProgress.textContent = '0%';
    disableReplayControls();
  });

  // Performance monitoring event listeners
  if (perfExportBtn) {
    perfExportBtn.addEventListener('click', () => {
      exportPerformanceReport();
    });
  }

  if (perfResetBtn) {
    perfResetBtn.addEventListener('click', () => {
      resetPerformanceStats();
    });
  }

  // ==================== Custom Input Event Listeners ====================

  // Toggle custom input container
  if (toggleCustomInputBtn) {
    toggleCustomInputBtn.addEventListener('click', () => {
      if (customInputContainer) {
        customInputContainer.style.display = customInputContainer.style.display === 'none' ? 'block' : 'none';
      }
    });
  }

  // Custom digits file button - triggers hidden file input
  if (customDigitsFileBtn && customDigitsFileInput) {
    customDigitsFileBtn.addEventListener('click', () => {
      customDigitsFileInput.click();
    });

    // Hidden file input change handler
    customDigitsFileInput.addEventListener('change', async (event) => {
      const file = event.target.files[0];
      if (file) {
        const result = await loadDigitsFromFile(file);
        if (result.success) {
          if (customDigitsInput) {
            customDigitsInput.value = result.digits.slice(0, 500).join('');
            customDigitsInput.dataset.fullDigits = result.digits.join(',');
          }
          alert(`成功加载 ${result.digits.length} 位数字`);
        } else {
          alert(`加载失败: ${result.error}`);
        }
      }
      // Reset the input
      event.target.value = '';
    });
  }

  // Load digits from input button
  if (customDigitsLoadBtn && customDigitsInput) {
    customDigitsLoadBtn.addEventListener('click', () => {
      const digits = parseDigitSequence(customDigitsInput.value);
      if (digits.length >= 10) {
        if (customDigitsInput) {
          customDigitsInput.dataset.fullDigits = digits.join(',');
        }
        alert(`已加载 ${digits.length} 位数字`);
      } else {
        alert(`数字太少，请输入至少 10 位数字（当前：${digits.length} 位）`);
      }
    });
  }

  // Save custom digits button
  if (customDigitsSaveBtn && customDigitsInput) {
    customDigitsSaveBtn.addEventListener('click', () => {
      const digits = customDigitsInput.dataset.fullDigits
        ? customDigitsInput.dataset.fullDigits.split(',').map(d => parseInt(d, 10))
        : parseDigitSequence(customDigitsInput.value);

      if (digits.length < 10) {
        alert(`数字太少，至少需要 10 位数字（当前：${digits.length} 位）`);
        return;
      }

      const name = prompt('输入序列名称:', `自定义序列 ${customDigitsManager.getSavedDigits().length + 1}`);
      if (name) {
        if (customDigitsManager.saveDigits(digits, name)) {
          alert('序列已保存！');
          updateCustomInputSavedList();
        } else {
          alert('保存失败');
        }
      }
    });
  }

  // Clear custom input button
  if (customDigitsClearBtn && customDigitsInput) {
    customDigitsClearBtn.addEventListener('click', () => {
      customDigitsInput.value = '';
      customDigitsInput.dataset.fullDigits = '';
      customDigitsInput.classList.remove('valid', 'invalid');
    });
  }

  // Refresh saved list button
  if (customInputRefreshBtn) {
    customInputRefreshBtn.addEventListener('click', () => {
      updateCustomInputSavedList();
    });
  }
}

/**
 * Save current configuration from UI
 */
function saveCurrentConfig() {
  const config = ConfigUI.getCurrentConfig();
  saveAnimationEffectsConfig();
  configManager.saveConfig(config);
}

// Helper to get next constant
function getNextConstant(current) {
  const constants = ['pi', 'e', 'sqrt2', 'phi'];
  const idx = constants.indexOf(current);
  return constants[(idx + 1) % constants.length];
}

// Render current path(s) based on mode
function renderCurrentPath() {
  const compareMode = compareModeCheckbox.checked;
  const mode = comparisonModeSelect.value;

  if (!compareMode || currentComparisonConfig === null) {
    // Single path mode
    if (currentPath.length > 0) {
      // Initialize animation manager with path for particle trail
      animationManager.setPath(currentPath);

      // Draw with animation manager
      animationManager.draw(renderer.ctx, currentPath, renderer.centerPath(currentPath), {
        color: colorPicker.value,
        backgroundColor: bgColorPicker.value,
      });
      updateStats(currentPath);
    }
    return;
  }

  // Comparison mode
  if (currentComparisonConfig.paths.length >= 2) {
    comparer.setMode(mode);
    comparer.renderComparison({
      paths: currentComparisonConfig.paths.map((path, i) => ({
        path,
        constantName: currentComparisonConfig.constants[i],
        mapperType: currentComparisonConfig.mapperTypes[i],
      })),
      colors: currentComparisonConfig.colors,
    });
    updateComparisonStats(
      currentComparisonConfig.paths[0],
      currentComparisonConfig.paths[1]
    );
  } else if (currentPath.length > 0) {
    // Initialize animation manager with path for particle trail
    animationManager.setPath(currentPath);

    // Draw with animation manager
    animationManager.draw(renderer.ctx, currentPath, renderer.centerPath(currentPath), {
      color: colorPicker.value,
      backgroundColor: bgColorPicker.value,
    });
    updateStats(currentPath);
  }
}

// Generate comparison path (two paths side by side)
async function generateComparison() {
  if (isAnimating) {
    renderer.stopAnimation();
    isAnimating = false;
  }

  const constant1 = constantSelect.value;
  const constant2 = getNextConstant(constant1);
  const mapperType1 = mapperSelect.value;
  const mapperType2 = mapper2Select.value;
  const steps1 = parseInt(stepSlider.value, 10);
  const steps2 = parseInt(step2Slider.value, 10);

  // Generate or load constant digits
  const digits1 = getConstantDigits(constant1, steps1 + 100);
  const digits2 = getConstantDigits(constant2, steps2 + 100);

  // Create mappers
  const mapper1 = createMapper(mapperType1);
  const mapper2 = createMapper(mapperType2);

  // Create walkers
  currentWalker = new Walker({
    mapper: mapper1,
    digits: digits1,
    startPosition: { x: 0, y: 0 },
    startAngle: 0,
    stepSize: 10,
  });

  currentWalker2 = new Walker({
    mapper: mapper2,
    digits: digits2,
    startPosition: { x: 0, y: 0 },
    startAngle: 0,
    stepSize: 10,
  });

  // Generate paths
  currentPath = currentWalker.walk(steps1);
  currentPath2 = currentWalker2.walk(steps2);

  // Save to history before updating UI
  saveToHistory();

  // Update comparison config
  currentComparisonConfig = {
    paths: [currentPath, currentPath2],
    colors: [colorPicker.value, color2Picker.value],
    constants: [constant1, constant2],
    mapperTypes: [mapperType1, mapperType2],
    mode: 'comparison',
  };

  // Render based on comparison mode
  const compareMode = compareModeCheckbox.checked;
  const mode = comparisonModeSelect.value;

  if (compareMode) {
    comparer.setMode(mode);
    comparer.renderComparison({
      paths: [
        { path: currentPath, constantName: constant1, mapperType: mapperType1 },
        { path: currentPath2, constantName: constant2, mapperType: mapperType2 },
      ],
      colors: [colorPicker.value, color2Picker.value],
    });

    // Update comparison stats
    updateComparisonStats(currentPath, currentPath2);
  } else {
    renderer.drawPath(currentPath, {
      color: colorPicker.value,
      backgroundColor: bgColorPicker.value,
    });
    updateStats(currentPath);
  }

  // Reset buttons
  generateCompareBtn.disabled = false;
  pauseBtn.disabled = false;
  pauseBtn.textContent = '暂停';
}

// Switch between single and comparison view
function switchComparisonView() {
  if (!currentComparisonConfig || currentComparisonConfig.paths.length < 2) {
    return;
  }

  const mode = comparisonModeSelect.value;
  const nextMode = mode === 'single' ? 'side-by-side' : mode === 'side-by-side' ? 'overlay' : 'single';

  comparisonModeSelect.value = nextMode;
  comparer.setMode(nextMode);

  if (nextMode === 'single') {
    // Show first path only
    renderer.drawPath(currentComparisonConfig.paths[0], {
      color: currentComparisonConfig.colors[0],
      backgroundColor: bgColorPicker.value,
    });
    updateStats(currentComparisonConfig.paths[0]);
    resetComparisonStats();
  } else {
    // Show comparison
    comparer.renderComparison({
      paths: currentComparisonConfig.paths.map((path, i) => ({
        path,
        constantName: currentComparisonConfig.constants[i],
        mapperType: currentComparisonConfig.mapperTypes[i],
      })),
      colors: currentComparisonConfig.colors,
    });
    if (currentComparisonConfig.paths.length >= 2) {
      updateComparisonStats(
        currentComparisonConfig.paths[0],
        currentComparisonConfig.paths[1]
      );
    } else {
      resetComparisonStats();
    }
  }
}

function updateStepValue() {
  stepValue.textContent = stepSlider.value;
}

function updateSpeedValue() {
  speedValue.textContent = 101 - speedSlider.value;
}

function updateStep2Value() {
  step2Value.textContent = step2Slider.value;
}

function updateSpeed2Value() {
  speed2Value.textContent = 101 - speed2Slider.value;
}

/**
 * Update undo/redo button states based on history
 */
function updateHistoryButtons() {
  const undoBtn = document.getElementById('undo-btn');
  const redoBtn = document.getElementById('redo-btn');

  if (undoBtn) {
    undoBtn.disabled = pathHistoryIndex <= 0;
  }
  if (redoBtn) {
    redoBtn.disabled = pathHistoryIndex >= pathHistory.length - 1;
  }
}

// Keyboard shortcuts for undo/redo
document.addEventListener('keydown', (e) => {
  // Ctrl+Z for undo
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
    e.preventDefault();
    undoPath();
  }
  // Ctrl+Y or Ctrl+Shift+Z for redo
  if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
    e.preventDefault();
    redoPath();
  }
});

/**
 * Update the saved custom digits list in UI
 */
function updateCustomInputSavedList() {
  if (!customInputSavedList) {
    return;
  }

  const sequences = customDigitsManager.getSavedDigits();
  customInputSavedList.innerHTML = '';

  if (sequences.length === 0) {
    customInputSavedList.innerHTML = '<li class="no-saved">暂无保存的序列</li>';
    return;
  }

  sequences.forEach(seq => {
    const li = document.createElement('li');
    li.className = 'custom-input-saved-item touch-target';
    li.innerHTML = `
      <span class="saved-name">${seq.name}</span>
      <span class="saved-count">${seq.digitCount} 位</span>
      <span class="saved-actions">
        <button class="saved-load-btn">加载</button>
        <button class="saved-export-btn">导出</button>
        <button class="saved-delete-btn" title="删除">❌</button>
      </span>
    `;

    li.querySelector('.saved-load-btn').addEventListener('click', () => {
      const loaded = customDigitsManager.loadSavedDigits(seq.id);
      if (loaded) {
        if (customDigitsInput) {
          customDigitsInput.value = loaded.digits.slice(0, 500).join('');
          customDigitsInput.dataset.fullDigits = loaded.digits.join(',');
        }
        alert(`已加载: ${loaded.name}`);
      }
    });

    li.querySelector('.saved-export-btn').addEventListener('click', () => {
      customDigitsManager.exportSequence(seq, `custom-${seq.name}`);
    });

    li.querySelector('.saved-delete-btn').addEventListener('click', () => {
      if (confirm(`确定要删除序列 "${seq.name}" 吗？`)) {
        customDigitsManager.deleteSavedDigits(seq.id);
        updateCustomInputSavedList();
      }
    });

    customInputSavedList.appendChild(li);
  });
}

async function generatePath() {
  if (isAnimating) {
    renderer.stopAnimation();
    isAnimating = false;
  }

  const constant = constantSelect.value;
  const mapperType = mapperSelect.value;
  const steps = parseInt(stepSlider.value, 10);
  // speed is available for future use (currently not used in path generation)
  // const speed = parseInt(speedSlider.value, 10);

  // Generate or load constant digits
  const digits = getConstantDigits(constant, steps + 100);

  // Create mapper
  const mapper = createMapper(mapperType);

  // Create walker
  currentWalker = new Walker({
    mapper,
    digits,
    startPosition: { x: 0, y: 0 },
    startAngle: 0,
    stepSize: 10, // Fixed step size for visualization
  });

  // Generate path
  currentPath = currentWalker.walk(steps);

  // Save to history before updating UI
  saveToHistory();

  // Draw path
  renderer.drawPath(currentPath, {
    color: colorPicker.value,
    backgroundColor: bgColorPicker.value,
  });

  // Update stats
  updateStats(currentPath);

  // Record performance data
  performanceStats.recordFrame();

  // Update undo/redo button states
  updateHistoryButtons();

  // Reset buttons
  generateBtn.disabled = false;
  pauseBtn.disabled = false;
  pauseBtn.textContent = '暂停';
}

function togglePause() {
  if (!isAnimating) {
    // Start animation
    isAnimating = true;
    generateBtn.disabled = true;
    pauseBtn.textContent = '继续';

    // Build animation effects config
    const effects = {};
    if (fadeoutEnableCheckbox.checked) {
      effects.fadeOut = {
        trailLength: parseInt(fadeoutTrailSlider.value, 10),
        fadeRate: parseFloat(fadeoutFadeSlider.value),
      };
    }
    if (particleEnableCheckbox.checked) {
      effects.particleTrail = {
        particleCount: parseInt(particleCountSlider.value, 10),
        particleSize: parseFloat(particleSizeSlider.value),
        particleSpeed: parseFloat(particleSpeedSlider.value),
        particleColor: '#ffffff',
      };
    }
    if (glowEnableCheckbox.checked) {
      effects.glow = {
        glowColor: glowColorPicker.value,
        glowBlur: parseInt(glowBlurSlider.value, 10),
        glowIntensity: parseFloat(glowIntensitySlider.value),
        pulseSpeed: parseFloat(glowPulseSlider.value),
      };
    }

    renderer.animatePath(currentPath, {
      stepsPerFrame: 20 - Math.min(19, Math.floor(speedSlider.value / 5)),
      speed: speedSlider.value,
      effects: effects,
      onFrame: (info) => {
        // Update stats during animation
        updateStats(currentPath.slice(0, info.current + 1));
      },
      onComplete: () => {
        isAnimating = false;
        generateBtn.disabled = false;
        pauseBtn.disabled = true;
        pauseBtn.textContent = '暂停';
      },
    });
  } else {
    // Resume animation
    isAnimating = false;
    pauseBtn.textContent = '暂停';
    // Animation was paused by stopAnimation, just continue

    // Build animation effects config
    const effects = {};
    if (fadeoutEnableCheckbox.checked) {
      effects.fadeOut = {
        trailLength: parseInt(fadeoutTrailSlider.value, 10),
        fadeRate: parseFloat(fadeoutFadeSlider.value),
      };
    }
    if (particleEnableCheckbox.checked) {
      effects.particleTrail = {
        particleCount: parseInt(particleCountSlider.value, 10),
        particleSize: parseFloat(particleSizeSlider.value),
        particleSpeed: parseFloat(particleSpeedSlider.value),
        particleColor: '#ffffff',
      };
    }
    if (glowEnableCheckbox.checked) {
      effects.glow = {
        glowColor: glowColorPicker.value,
        glowBlur: parseInt(glowBlurSlider.value, 10),
        glowIntensity: parseFloat(glowIntensitySlider.value),
        pulseSpeed: parseFloat(glowPulseSlider.value),
      };
    }

    renderer.animatePath(currentPath, {
      stepsPerFrame: 20 - Math.min(19, Math.floor(speedSlider.value / 5)),
      speed: speedSlider.value,
      effects: effects,
      onFrame: (info) => {
        updateStats(currentPath.slice(0, info.current + 1));
      },
      onComplete: () => {
        isAnimating = false;
        generateBtn.disabled = false;
        pauseBtn.disabled = true;
        pauseBtn.textContent = '暂停';
      },
    });
  }
}

// ==================== Audio Functions ====================

/**
 * Generate audio from current path
 */
function generateSound() {
  if (currentPath.length < 2) {
    alert('请先生成路径');
    return;
  }

  // Get audio config from UI
  const config = {
    baseFrequency: parseInt(baseFrequencySlider.value, 10),
    frequencyRange: parseInt(frequencyRangeSlider.value, 10),
    noteDuration: parseFloat(noteDurationSlider.value),
    volume: parseInt(volumeSlider.value, 10) / 100,
    tempo: parseInt(tempoSlider.value, 10),
    waveform: waveformSelect.value,
  };

  // Generate audio data
  currentAudioData = generatePathAudio(currentPath, config);

  // Update UI
  audioDuration.textContent = currentAudioData.duration.toFixed(2);
  audioDigitCount.textContent = currentAudioData.audioData.digits.length;

  // Enable audio controls
  playSoundBtn.disabled = false;
  stopSoundBtn.disabled = false;
  exportAudioBtn.disabled = false;

  alert('音效已生成！');
}

/**
 * Play the current audio
 */
function playSound() {
  if (!currentAudioData) {
    alert('请先生成音效');
    return;
  }

  // Initialize audio context if needed
  audioPlayer.init();
  audioPlayer.resume();

  // Update player config
  audioPlayer.setConfig({
    baseFrequency: parseInt(baseFrequencySlider.value, 10),
    frequencyRange: parseInt(frequencyRangeSlider.value, 10),
    noteDuration: parseFloat(noteDurationSlider.value),
    volume: parseInt(volumeSlider.value, 10) / 100,
    tempo: parseInt(tempoSlider.value, 10),
    waveform: waveformSelect.value,
  });

  // Load and play path
  audioPlayer.loadPath(currentPath);
  audioPlayer.play();

  // Update button states
  playSoundBtn.disabled = true;
  pauseSoundBtn.disabled = false;
  stopSoundBtn.disabled = false;
}

/**
 * Pause audio playback
 */
function pauseSound() {
  if (!currentAudioData) {
    return;
  }

  audioPlayer.pause();
  playSoundBtn.disabled = false;
  pauseSoundBtn.disabled = true;
}

/**
 * Stop audio playback
 */
function stopSound() {
  if (!currentAudioData) {
    return;
  }

  audioPlayer.stop();
  playSoundBtn.disabled = false;
  pauseSoundBtn.disabled = true;
  stopSoundBtn.disabled = true;
}

/**
 * Export audio as WAV file
 */
function exportAudio() {
  if (!currentAudioData) {
    alert('请先生成音效');
    return;
  }

  // Get audio config from UI
  const config = {
    baseFrequency: parseInt(baseFrequencySlider.value, 10),
    frequencyRange: parseInt(frequencyRangeSlider.value, 10),
    noteDuration: parseFloat(noteDurationSlider.value),
    volume: parseInt(volumeSlider.value, 10) / 100,
    tempo: parseInt(tempoSlider.value, 10),
    waveform: waveformSelect.value,
    sampleRate: 44100,
  };

  const timestamp = Date.now();
  exportPathToAudio(currentPath, `pi-walking-audio-${timestamp}`, config);
}

function resetPath() {
  renderer.stopAnimation();
  isAnimating = false;
  currentPath = [];
  currentPath2 = [];
  currentWalker = null;
  currentWalker2 = null;
  currentComparisonConfig = null;

  // Reset animation manager
  animationManager.reset();

  // Clear history
  pathHistory = [];
  pathHistoryIndex = -1;
  updateHistoryButtons();

  // Clear canvas
  renderer.reset();

  // Reset buttons
  generateBtn.disabled = false;
  generateCompareBtn.disabled = false;
  pauseBtn.disabled = true;
  pauseBtn.textContent = '暂停';

  // Reset replay controls
  disableReplayControls();

  // Reset stats
  document.getElementById('stat-length').textContent = '0';
  document.getElementById('stat-distance').textContent = '0';
  document.getElementById('stat-loops').textContent = '0';
  document.getElementById('stat-current').textContent = '-';
  resetComparisonStats();
}

/**
 * Update statistics display for a path
 * @param {Array} path - Path array to analyze
 */
function updateStats(path) {
  if (!path || path.length === 0) {return;}

  const stats = analyzer.calculatePathStats(path);
  const digitDist = analyzer.calculateDigitDistribution(path);
  const angleDist = analyzer.calculateAngleDistribution(path);

  // Update basic stats
  document.getElementById('stat-length').textContent = path.length - 1;
  document.getElementById('stat-distance').textContent = stats.maxDistance.toFixed(2);
  document.getElementById('stat-loops').textContent = stats.loopCount;
  document.getElementById('stat-current').textContent = path[path.length - 1]?.digit ?? '-';
  document.getElementById('stat-entropy').textContent = digitDist.entropy.toFixed(4);
  document.getElementById('stat-avg-turn').textContent = stats.averageTurnAngle.toFixed(2);

  // Update comparison stats if in comparison mode
  if (currentComparisonConfig) {
    updateComparisonStats(currentComparisonConfig.paths[0], currentComparisonConfig.paths[1]);
  }

  // Update distribution charts
  renderDigitDistribution(digitDist);
  renderAngleDistribution(angleDist);
}

/**
 * Render digit distribution histogram
 * @param {DigitDistribution} dist - Digit distribution from analyzer
 */
function renderDigitDistribution(dist) {
  const container = document.getElementById('digit-distribution');
  if (!container) {return;}

  const maxCount = Math.max(...dist.counts, 1);

  let html = '<div class="histogram">';
  for (let i = 0; i < 10; i++) {
    const height = (dist.counts[i] / maxCount) * 100;
    html += `<div class="histogram-bar" style="height: ${height}%">
      <span class="bar-value">${dist.counts[i]}</span>
      <span class="bar-label">${i}</span>
    </div>`;
  }
  html += '</div>';

  container.innerHTML = html;
}

/**
 * Render angle distribution histogram
 * @param {AngleDistribution} dist - Angle distribution from analyzer
 */
function renderAngleDistribution(dist) {
  const container = document.getElementById('angle-distribution');
  if (!container) {return;}

  const maxCount = Math.max(...dist.bins, 1);

  // Create 36 bins (10 degrees each)
  let html = '<div class="histogram angle-histogram">';
  for (let i = 0; i < 36; i++) {
    const height = (dist.bins[i] / maxCount) * 100;
    // Show label every 6 bins (60 degrees)
    const label = i % 6 === 0 ? Math.round(i * dist.binSize) : '';
    html += `<div class="histogram-bar" style="height: ${height}%">
      <span class="bar-value">${(dist.bins[i] * 100).toFixed(1)}%</span>
      ${label ? `<span class="bar-label">${label}°</span>` : ''}
    </div>`;
  }
  html += '</div>';

  container.innerHTML = html;
}

/**
 * Update comparison statistics display
 * @param {Array} path1 - First path
 * @param {Array} path2 - Second path
 */
function updateComparisonStats(path1, path2) {
  if (!path1 || !path2 || path1.length === 0 || path2.length === 0) {
    resetComparisonStats();
    return;
  }

  // Calculate comparison stats using analyzer
  const comparison = analyzer.comparePaths(path1, path2);

  // Update DOM with comparison results
  document.getElementById('compare-dist-diff').textContent = comparison.pathDiff.maxDistanceDiff.toFixed(2);
  document.getElementById('compare-endpoint-dist').textContent = comparison.pathDiff.endPointDistanceDiff.toFixed(2);
  document.getElementById('compare-correlation').textContent = comparison.overallSimilarity.toFixed(3);
}

/**
 * Reset comparison statistics display to default values
 */
function resetComparisonStats() {
  document.getElementById('compare-dist-diff').textContent = '-';
  document.getElementById('compare-endpoint-dist').textContent = '-';
  document.getElementById('compare-correlation').textContent = '-';
}

// Expose for global access
window.PiWalkingApp = {
  generatePath,
  resetPath,
};

/**
 * Update SVG chunk size display
 */
function updateSvgChunkSizeValue() {
  svgChunkSizeValue.textContent = svgChunkSizeSlider.value;
}

/**
 * Handle PNG export
 */
function handleExportPNG() {
  if (currentComparisonConfig && currentComparisonConfig.paths.length >= 2) {
    // Export comparison mode
    const compareMode = compareModeCheckbox.checked;
    if (compareMode) {
      exporter.exportMultipleToPNG(
        currentComparisonConfig.paths,
        currentComparisonConfig.colors,
        `pi-walking-comparison-${Date.now()}`
      );
      return;
    }
  }
  // Single path export
  exporter.exportToPNG(
    currentPath,
    `pi-walking-path-${Date.now()}`,
    { width: 1200, height: 900 }
  );
}

/**
 * Handle SVG export
 */
function handleExportSVG() {
  if (currentComparisonConfig && currentComparisonConfig.paths.length >= 2) {
    // For SVG comparison, export each path separately
    const timestamp = Date.now();
    exporter.exportToSVG(
      currentComparisonConfig.paths[0],
      `pi-walking-path1-${timestamp}`,
      { width: 1200, height: 900 }
    );
    exporter.exportToSVG(
      currentComparisonConfig.paths[1],
      `pi-walking-path2-${timestamp}`,
      { width: 1200, height: 900 }
    );
    return;
  }
  exporter.exportToSVG(
    currentPath,
    `pi-walking-path-${Date.now()}`,
    {
      width: 1200,
      height: 900,
      compress: compressSvgCheckbox.checked,
      useSVG2: useSvg2Checkbox.checked,
    }
  );
}

/**
 * Handle chunked SVG export for long paths
 */
function handleExportSVGChunked() {
  if (!currentPath || currentPath.length < 2) {
    alert('没有可导出的路径数据。请先生成路径。');
    return;
  }

  const chunkSize = parseInt(svgChunkSizeSlider.value, 10);
  const compress = compressSvgCheckbox.checked;
  const useSVG2 = useSvg2Checkbox.checked;

  if (currentComparisonConfig && currentComparisonConfig.paths.length >= 2) {
    // Export each path with chunked mode
    const timestamp = Date.now();
    exporter.exportToSVG(
      currentComparisonConfig.paths[0],
      `pi-walking-path1-${timestamp}`,
      {
        width: 1200,
        height: 900,
        chunked: true,
        chunkSize,
        compress,
        useSVG2,
      }
    );
    exporter.exportToSVG(
      currentComparisonConfig.paths[1],
      `pi-walking-path2-${timestamp}`,
      {
        width: 1200,
        height: 900,
        chunked: true,
        chunkSize,
        compress,
        useSVG2,
      }
    );
    return;
  }

  exporter.exportToSVG(
    currentPath,
    `pi-walking-path-${Date.now()}`,
    {
      width: 1200,
      height: 900,
      chunked: true,
      chunkSize,
      compress,
      useSVG2,
    }
  );
}

/**
 * Handle animated SVG export
 */
function handleExportSVGAnimated() {
  if (!currentPath || currentPath.length < 2) {
    alert('没有可导出的路径数据。请先生成路径。');
    return;
  }

  if (currentComparisonConfig && currentComparisonConfig.paths.length >= 2) {
    // Export animated SVG for comparison - use first path
    const timestamp = Date.now();
    exporter.exportToAnimatedSVG(
      currentComparisonConfig.paths[0],
      `pi-walking-path1-${timestamp}-anim`,
      { duration: 30, loop: true }
    );
    exporter.exportToAnimatedSVG(
      currentComparisonConfig.paths[1],
      `pi-walking-path2-${timestamp}-anim`,
      { duration: 30, loop: true }
    );
    return;
  }

  exporter.exportToAnimatedSVG(
    currentPath,
    `pi-walking-path-${Date.now()}-anim`,
    { duration: 30, loop: true }
  );
}

/**
 * Handle JSON export
 */
function handleExportJSON() {
  const compress = compressJsonCheckbox.checked;

  if (currentComparisonConfig && currentComparisonConfig.paths.length >= 2) {
    // Export comparison mode - export each path separately
    const timestamp = Date.now();
    const comparisonPath1 = currentComparisonConfig.paths[0];
    const comparisonPath2 = currentComparisonConfig.paths[1];

    // Export first path
    exporter.exportToJSON(
      comparisonPath1,
      `pi-walking-path1-${timestamp}`,
      { compress }
    );

    // Export second path
    exporter.exportToJSON(
      comparisonPath2,
      `pi-walking-path2-${timestamp}`,
      { compress }
    );

    // Also export comparison metadata as separate file
    const exportData = {
      metadata: {
        timestamp: new Date().toISOString(),
        comparison: {
          paths: currentComparisonConfig.paths.map((path, i) => ({
            length: path.length,
            constant: currentComparisonConfig.constants[i],
            mapperType: currentComparisonConfig.mapperTypes[i],
          })),
          statistics: currentComparisonConfig.paths.map(path => analyzer.analyzePath(path)),
        },
      },
    };
    const jsonString = compress ? JSON.stringify(exportData) : JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `pi-walking-comparison-${timestamp}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }

  // Single path export using exporter's exportToJSON method
  exporter.exportToJSON(
    currentPath,
    `pi-walking-path-${Date.now()}`,
    { compress }
  );
}

/**
 * History management for undo/redo functionality
 */

/**
 * Save current path state to history
 */
function saveToHistory() {
  if (currentPath.length === 0) {return;}

  // Remove future history if we're not at the end
  if (pathHistoryIndex < pathHistory.length - 1) {
    pathHistory = pathHistory.slice(0, pathHistoryIndex + 1);
  }

  // Add current state to history
  pathHistory.push({
    path: [...currentPath],
    path2: [...currentPath2],
    constant: constantSelect.value,
    mapperType: mapperSelect.value,
    steps: parseInt(stepSlider.value, 10),
    color: colorPicker.value,
    color2: color2Picker.value,
  });

  // Limit history size
  if (pathHistory.length > MAX_HISTORY_SIZE) {
    pathHistory.shift();
  } else {
    pathHistoryIndex++;
  }
}

/**
 * Undo last path generation
 */
function undoPath() {
  if (pathHistoryIndex <= 0) {
    // Nothing to undo, but we can reset to empty
    resetPath();
    return;
  }

  pathHistoryIndex--;
  const state = pathHistory[pathHistoryIndex];

  // Restore state
  currentPath = [...state.path];
  currentPath2 = [...state.path2];
  constantSelect.value = state.constant;
  mapperSelect.value = state.mapperType;
  stepSlider.value = state.steps;
  colorPicker.value = state.color;
  color2Picker.value = state.color2;

  updateStepValue();
  updateSpeedValue();

  // Re-render
  renderCurrentPath();
}

/**
 * Redo undone path generation
 */
function redoPath() {
  if (pathHistoryIndex >= pathHistory.length - 1) {
    return; // Nothing to redo
  }

  pathHistoryIndex++;
  const state = pathHistory[pathHistoryIndex];

  // Restore state
  currentPath = [...state.path];
  currentPath2 = [...state.path2];
  constantSelect.value = state.constant;
  mapperSelect.value = state.mapperType;
  stepSlider.value = state.steps;
  colorPicker.value = state.color;
  color2Picker.value = state.color2;

  updateStepValue();
  updateSpeedValue();

  // Re-render
  renderCurrentPath();
}

/**
 * Theme management
 */

/**
 * Toggle between light and dark theme
 * (Used by theme select UI)
 */
function _toggleThemeInternal() {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  setTheme(currentTheme);
  localStorage.setItem('piWalkingTheme', currentTheme);
}

// For external access and testing
window.PiWalkingApp.toggleTheme = _toggleThemeInternal;

/**
 * Set theme explicitly
 * @param {string} theme - 'light' or 'dark'
 */
function setTheme(theme) {
  currentTheme = theme;
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

/**
 * Initialize theme from localStorage or system preference
 */
function initTheme() {
  const savedTheme = localStorage.getItem('piWalkingTheme');
  if (savedTheme) {
    setTheme(savedTheme);
    currentTheme = savedTheme;
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    setTheme('dark');
    currentTheme = 'dark';
  }
}

/**
 * Performance optimization: Throttle expensive operations
 */
const PerformanceUtils = {
  // Throttle function to limit how often a function can be called
  throttle: function(fn, delay) {
    let lastCall = 0;
    return function(...args) {
      const now = Date.now();
      if (now - lastCall >= delay) {
        lastCall = now;
        return fn.apply(this, args);
      }
      return null;
    };
  },

  // Debounce function to wait until after a series of calls
  debounce: function(fn, delay) {
    let timeoutId;
    return function(...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        fn.apply(this, args);
      }, delay);
    };
  },

  // Request animation frame wrapper for smooth animations
  animate: function(callback) {
    let animationFrameId;
    const loop = (timestamp) => {
      if (callback(timestamp) !== false) {
        animationFrameId = requestAnimationFrame(loop);
      }
    };
    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  },

  // Batch updates for better performance
  batchUpdates: function(updates, callback) {
    // Collect all updates
    const results = [];
    for (const update of updates) {
      results.push(update());
    }
    // Execute callback after all updates
    if (callback) {
      callback(results);
    }
  },
};

// Expose performance utils
window.PiWalkingApp.PerformanceUtils = PerformanceUtils;

// ==================== Replay Control Helper Functions ====================

/**
 * Enable replay control buttons
 * @param {boolean} hasPath - Whether there is path data loaded
 */
function enableReplayControls(hasPath = true) {
  if (!hasPath) {
    replayControls.style.display = 'none';
    return;
  }
  replayControls.style.display = 'block';
  replayPauseBtn.disabled = false;
  replayResumeBtn.disabled = true;
  replaySingleStepBtn.disabled = false;
  replayStopBtn.disabled = false;
  replayResetBtn.disabled = false;
}

/**
 * Disable replay control buttons
 */
function disableReplayControls() {
  replayControls.style.display = 'none';
  replayPauseBtn.disabled = true;
  replayResumeBtn.disabled = true;
  replaySingleStepBtn.disabled = true;
  replayStopBtn.disabled = true;
  replayResetBtn.disabled = true;
  replayStepSlider.value = 0;
  replayStepValue.textContent = '0';
  replayTotalValue.textContent = '0';
  replayProgress.textContent = '0%';
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Expose performance stats for global access
window.performanceStats = performanceStats;

// ==================== Performance Monitoring Functions ====================

/**
 * Export performance report as JSON file
 */
function exportPerformanceReport() {
  const report = performanceStats.generateReport();
  const jsonString = JSON.stringify(report, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `pi-walking-performance-${Date.now()}.json`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Reset performance statistics
 */
function resetPerformanceStats() {
  if (confirm('确定要重置所有性能数据吗？')) {
    // Reset FPS monitor
    if (performanceStats?.fpsMonitor) {
      performanceStats.fpsMonitor.frameCount = 0;
      performanceStats.fpsMonitor.lastTime = performance.now();
      performanceStats.fpsMonitor.fpsHistory = [];
    }

    // Reset memory monitor
    if (performanceStats?.memoryMonitor) {
      performanceStats.memoryMonitor.history = [];
      performanceStats.memoryMonitor.sampleCount = 0;
    }

    // Reset render times
    if (performanceStats?.renderTimes) {
      performanceStats.renderTimes = [];
    }

    // Reset categories
    if (performanceStats?.categories) {
      Object.keys(performanceStats.categories).forEach(key => {
        if (performanceStats.categories[key]) {
          performanceStats.categories[key].elapsed = 0;
          performanceStats.categories[key].count = 0;
        }
      });
    }

    // Reset rendering stats
    if (performanceStats?.categories) {
      performanceStats.categories.renderingPixelCount = 0;
      performanceStats.categories.pathLength = 0;
    }

    // Reset feature usage
    if (performanceStats?.featureUsage) {
      Object.keys(performanceStats.featureUsage).forEach(key => {
        performanceStats.featureUsage[key] = 0;
      });
    }

    // Update UI
    updatePerformanceUI();
    alert('性能数据已重置！');
  }
}

/**
 * Update performance monitoring UI
 */
function updatePerformanceUI() {
  if (!performanceStats) {return;}

  const snapshot = performanceStats.getSnapshot();

  // Update FPS values
  if (perfFps) {
    perfFps.textContent = snapshot.fps.current.toFixed(1);
  }
  if (perfFpsAvg) {
    perfFpsAvg.textContent = snapshot.fps.average.toFixed(1);
  }
  if (perfFpsMin) {
    perfFpsMin.textContent = snapshot.fps.min.toFixed(1);
  }
  if (perfFpsMax) {
    perfFpsMax.textContent = snapshot.fps.max.toFixed(1);
  }

  // Update FPS status
  if (perfFpsStatus) {
    perfFpsStatus.textContent = snapshot.fps.status.toUpperCase();
    perfFpsStatus.className = `perf-status ${snapshot.fps.status}`;
  }

  // Update memory
  if (perfMemory) {
    if (snapshot.memory.current) {
      perfMemory.textContent = `${snapshot.memory.current.usedMB} MB (${snapshot.memory.current.usagePercent}%)`;
    } else {
      perfMemory.textContent = 'N/A';
    }
  }

  // Update render time
  if (perfRenderTime) {
    perfRenderTime.textContent = snapshot.renderTimes.average + ' ms';
  }

  // Update render count
  if (perfRenderCount) {
    perfRenderCount.textContent = snapshot.renderTimes.count;
  }

  // Update recommendations
  if (perfRecommendation) {
    const report = performanceStats.generateReport();
    if (report.recommendations && report.recommendations.length > 0) {
      perfRecommendation.textContent = report.recommendations[0].message;
      perfRecommendation.className = 'perf-value perf-critical';
    } else {
      perfRecommendation.textContent = '系统运行良好';
      perfRecommendation.className = 'perf-value';
    }
  }
}

// Update performance UI on动画 frame for real-time updates
let performanceAnimationId = null;
function updatePerformanceLoop() {
  updatePerformanceUI();
  performanceAnimationId = requestAnimationFrame(updatePerformanceLoop);
}

// ==================== Animation Effects Functions ====================

/**
 * Apply animation effect for preview
 * @param {string} effectType - 'fadeInOut', 'particleTrail', or 'glow'
 */
function applyAnimationEffect(effectType) {
  // Reset all effects first
  animationManager.reset();

  // Apply the selected effect with default settings
  if (effectType === 'fadeInOut') {
    animationManager.enableEffect('fadeOut', {
      trailLength: parseInt(fadeoutTrailSlider.value, 10),
      fadeRate: parseFloat(fadeoutFadeSlider.value),
    });
    animationManager.enableEffect('glow', {
      glowColor: glowColorPicker.value,
      glowBlur: parseInt(glowBlurSlider.value, 10),
      glowIntensity: parseFloat(glowIntensitySlider.value),
      pulseSpeed: parseFloat(glowPulseSlider.value),
    });
  } else if (effectType === 'particleTrail') {
    animationManager.enableEffect('particleTrail', {
      particleCount: parseInt(particleCountSlider.value, 10),
      particleSize: parseFloat(particleSizeSlider.value),
      particleSpeed: parseFloat(particleSpeedSlider.value),
      particleColor: '#ffffff',
      particleLifetime: 30,
    });
    animationManager.enableEffect('glow', {
      glowColor: glowColorPicker.value,
      glowBlur: parseInt(glowBlurSlider.value, 10),
      glowIntensity: parseFloat(glowIntensitySlider.value),
      pulseSpeed: parseFloat(glowPulseSlider.value),
    });
  } else if (effectType === 'glow') {
    animationManager.enableEffect('glow', {
      glowColor: glowColorPicker.value,
      glowBlur: parseInt(glowBlurSlider.value, 10),
      glowIntensity: parseFloat(glowIntensitySlider.value),
      pulseSpeed: parseFloat(glowPulseSlider.value),
    });
  }
}

/**
 * Reset all animation effects to original state
 */
function resetAnimationEffects() {
  animationManager.reset();

  // Reset UI checkboxes
  fadeoutEnableCheckbox.checked = false;
  particleEnableCheckbox.checked = false;
  glowEnableCheckbox.checked = false;

  // Hide options sections
  fadeoutOptions.style.display = 'none';
  particleOptions.style.display = 'none';
  glowOptions.style.display = 'none';

  // Re-render current path
  if (currentPath.length > 0) {
    renderCurrentPath();
  }

  alert('动画特效已重置！');
}

/**
 * Save current animation effects config
 */
function saveAnimationEffectsConfig() {
  if (!configManager) {return;}

  const config = configManager.loadConfig() || {};
  config.animationEffects = {
    fadeOut: {
      enabled: fadeoutEnableCheckbox.checked,
      trailLength: parseInt(fadeoutTrailSlider.value, 10),
      fadeRate: parseFloat(fadeoutFadeSlider.value),
    },
    particleTrail: {
      enabled: particleEnableCheckbox.checked,
      particleCount: parseInt(particleCountSlider.value, 10),
      particleSize: parseFloat(particleSizeSlider.value),
      particleSpeed: parseFloat(particleSpeedSlider.value),
    },
    glow: {
      enabled: glowEnableCheckbox.checked,
      glowColor: glowColorPicker.value,
      glowBlur: parseInt(glowBlurSlider.value, 10),
      glowIntensity: parseFloat(glowIntensitySlider.value),
      pulseSpeed: parseFloat(glowPulseSlider.value),
    },
  };
  configManager.saveConfig(config);
}

/**
 * Load animation effects config from saved state
 */
function loadAnimationEffectsConfig() {
  if (!configManager) {return;}

  const config = configManager.loadConfig();
  if (!config || !config.animationEffects) {return;}

  const effects = config.animationEffects;

  // Fade-out effects
  if (effects.fadeOut) {
    fadeoutEnableCheckbox.checked = effects.fadeOut.enabled || false;
    fadeoutTrailSlider.value = effects.fadeOut.trailLength ?? 20;
    fadeoutTrailValue.textContent = fadeoutTrailSlider.value;
    fadeoutFadeSlider.value = effects.fadeOut.fadeRate ?? 0.1;
    fadeoutFadeValue.textContent = parseFloat(fadeoutFadeSlider.value).toFixed(2);
    fadeoutOptions.style.display = effects.fadeOut.enabled ? 'block' : 'none';
  }

  // Particle trail effects
  if (effects.particleTrail) {
    particleEnableCheckbox.checked = effects.particleTrail.enabled || false;
    particleCountSlider.value = effects.particleTrail.particleCount ?? 50;
    particleCountValue.textContent = particleCountSlider.value;
    particleSizeSlider.value = effects.particleTrail.particleSize ?? 2;
    particleSizeValue.textContent = particleSizeSlider.value;
    particleSpeedSlider.value = effects.particleTrail.particleSpeed ?? 1;
    particleSpeedValue.textContent = particleSpeedSlider.value;
    particleOptions.style.display = effects.particleTrail.enabled ? 'block' : 'none';
  }

  // Glow effects
  if (effects.glow) {
    glowEnableCheckbox.checked = effects.glow.enabled || false;
    glowColorPicker.value = effects.glow.glowColor || '#3498db';
    glowBlurSlider.value = effects.glow.glowBlur ?? 10;
    glowBlurValue.textContent = glowBlurSlider.value;
    glowIntensitySlider.value = effects.glow.glowIntensity ?? 0.8;
    glowIntensityValue.textContent = parseFloat(glowIntensitySlider.value).toFixed(1);
    glowPulseSlider.value = effects.glow.pulseSpeed ?? 0;
    glowPulseValue.textContent = parseFloat(glowPulseSlider.value).toFixed(1);
    glowOptions.style.display = effects.glow.enabled ? 'block' : 'none';
  }
}

// Start performance UI update loop
updatePerformanceLoop();
