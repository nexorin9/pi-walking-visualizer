/**
 * Configuration Management Module
 * Provides functionality to save and load user configurations
 */

// Configuration schema
export const DEFAULT_CONFIG = {
  constant: 'pi',
  mapperType: 'fixed',
  steps: 1000,
  speed: 50,
  color: '#3498db',
  color2: '#e74c3c',
  bgColor: '#ffffff',
  theme: 'light',
  compareMode: true,
  syncView: false,
  comparisonMode: 'side-by-side',
};

/**
 * ConfigManager class for managing application configuration
 */
export class ConfigManager {
  /**
   * @param {Object} options - Configuration options
   */
  constructor(options = {}) {
    this.storageKey = options.storageKey ?? 'piWalkingConfig';
    this.storage = options.storage ?? localStorage;
  }

  /**
   * Get saved configuration from localStorage
   * @returns {Object} Configuration object
   */
  loadConfig() {
    try {
      const saved = this.storage.getItem(this.storageKey);
      if (!saved) {
        return { ...DEFAULT_CONFIG };
      }

      const config = JSON.parse(saved);
      return { ...DEFAULT_CONFIG, ...config };
    } catch (e) {
      console.warn('Failed to load config:', e);
      return { ...DEFAULT_CONFIG };
    }
  }

  /**
   * Save configuration to localStorage
   * @param {Object} config - Configuration object to save
   * @returns {boolean} True if successful
   */
  saveConfig(config) {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(config));
      return true;
    } catch (e) {
      console.warn('Failed to save config:', e);
      return false;
    }
  }

  /**
   * Update partial configuration
   * @param {Object} updates - Configuration updates
   * @returns {boolean} True if successful
   */
  updateConfig(updates) {
    const current = this.loadConfig();
    const newConfig = { ...current, ...updates };
    return this.saveConfig(newConfig);
  }

  /**
   * Clear all saved configuration
   * @returns {boolean} True if successful
   */
  clearConfig() {
    try {
      this.storage.removeItem(this.storageKey);
      return true;
    } catch (e) {
      console.warn('Failed to clear config:', e);
      return false;
    }
  }

  /**
   * Export configuration to JSON file
   * @param {Object} config - Configuration to export
   * @param {string} filename - Filename for exported config (default: 'pi-walking-config')
   */
  exportConfig(config, filename = 'pi-walking-config') {
    const jsonString = JSON.stringify(config, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${filename}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Import configuration from JSON file
   * @param {string} jsonString - JSON string to parse
   * @returns {Object} Parsed configuration
   */
  importConfig(jsonString) {
    try {
      const config = JSON.parse(jsonString);
      this.saveConfig(config);
      return config;
    } catch (e) {
      console.warn('Failed to import config:', e);
      throw new Error('Invalid configuration format');
    }
  }
}

/**
 * UI Helper functions for configuration management
 */
export const ConfigUI = {
  /**
   * Create save/load UI elements
   * @param {ConfigManager} configManager - ConfigManager instance
   * @returns {Object} UI controls
   */
  createUI(configManager) {
    // Create config buttons container
    const container = document.createElement('div');
    container.className = 'config-buttons';

    // Save button
    const saveBtn = document.createElement('button');
    saveBtn.textContent = '保存配置';
    saveBtn.title = '保存当前配置到浏览器';
    saveBtn.addEventListener('click', () => {
      const config = ConfigUI.getCurrentConfig();
      configManager.saveConfig(config);
      alert('配置已保存！');
    });

    // Load button
    const loadBtn = document.createElement('button');
    loadBtn.textContent = '加载配置';
    loadBtn.title = '从浏览器加载配置';
    loadBtn.addEventListener('click', () => {
      const config = configManager.loadConfig();
      ConfigUI.applyConfig(config);
      alert('配置已加载！');
    });

    // Export button
    const exportBtn = document.createElement('button');
    exportBtn.textContent = '导出配置';
    exportBtn.title = '导出配置为 JSON 文件';
    exportBtn.addEventListener('click', () => {
      const config = this.getCurrentConfig();
      configManager.exportConfig(config);
    });

    // Import button
    const importBtn = document.createElement('button');
    importBtn.textContent = '导入配置';
    importBtn.title = '从 JSON 文件导入配置';
    importBtn.addEventListener('click', () => {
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
            this.applyConfig(config);
            alert('配置已导入！');
          } catch (err) {
            alert(`导入失败：${err.message}`);
          }
        };
        reader.readAsText(file);
      });
      input.click();
    });

    // Reset button
    const resetBtn = document.createElement('button');
    resetBtn.textContent = '重置配置';
    resetBtn.title = '恢复默认配置';
    resetBtn.addEventListener('click', () => {
      if (confirm('确定要恢复默认配置吗？当前配置将被覆盖。')) {
        configManager.clearConfig();
        this.applyConfig(DEFAULT_CONFIG);
        alert('配置已重置！');
      }
    });

    container.appendChild(saveBtn);
    container.appendChild(loadBtn);
    container.appendChild(exportBtn);
    container.appendChild(importBtn);
    container.appendChild(resetBtn);

    return { container, saveBtn, loadBtn, exportBtn, importBtn, resetBtn };
  },

  /**
   * Get current configuration from UI
   * @returns {Object} Current configuration
   */
  getCurrentConfig() {
    const constantSelect = document.getElementById('constant-select');
    const mapperSelect = document.getElementById('mapper-select');
    const stepSlider = document.getElementById('step-slider');
    const speedSlider = document.getElementById('speed-slider');
    const colorPicker = document.getElementById('color-picker');
    const color2Picker = document.getElementById('color2-picker');
    const bgColorPicker = document.getElementById('bg-color-picker');
    const themeSelect = document.getElementById('theme-select');
    const compareModeCheckbox = document.getElementById('compare-mode-checkbox');
    const syncViewCheckbox = document.getElementById('sync-view-checkbox');
    const comparisonModeSelect = document.getElementById('comparison-mode');

    return {
      constant: constantSelect ? constantSelect.value : 'pi',
      mapperType: mapperSelect ? mapperSelect.value : 'fixed',
      steps: stepSlider ? parseInt(stepSlider.value, 10) : 1000,
      speed: speedSlider ? parseInt(speedSlider.value, 10) : 50,
      color: colorPicker ? colorPicker.value : '#3498db',
      color2: color2Picker ? color2Picker.value : '#e74c3c',
      bgColor: bgColorPicker ? bgColorPicker.value : '#ffffff',
      theme: themeSelect ? themeSelect.value : 'light',
      compareMode: compareModeCheckbox ? compareModeCheckbox.checked : true,
      syncView: syncViewCheckbox ? syncViewCheckbox.checked : false,
      comparisonMode: comparisonModeSelect ? comparisonModeSelect.value : 'side-by-side',
    };
  },

  /**
   * Apply configuration to UI
   * @param {Object} config - Configuration to apply
   */
  applyConfig(config) {
    const constantSelect = document.getElementById('constant-select');
    const mapperSelect = document.getElementById('mapper-select');
    const stepSlider = document.getElementById('step-slider');
    const speedSlider = document.getElementById('speed-slider');
    const colorPicker = document.getElementById('color-picker');
    const color2Picker = document.getElementById('color2-picker');
    const bgColorPicker = document.getElementById('bg-color-picker');
    const themeSelect = document.getElementById('theme-select');
    const compareModeCheckbox = document.getElementById('compare-mode-checkbox');
    const syncViewCheckbox = document.getElementById('sync-view-checkbox');
    const comparisonModeSelect = document.getElementById('comparison-mode');

    if (constantSelect && config.constant) {
      constantSelect.value = config.constant;
    }
    if (mapperSelect && config.mapperType) {
      mapperSelect.value = config.mapperType;
    }
    if (stepSlider && config.steps) {
      stepSlider.value = config.steps;
      const stepValue = document.getElementById('step-value');
      if (stepValue) {
        stepValue.textContent = config.steps;
      }
    }
    if (speedSlider && config.speed) {
      speedSlider.value = config.speed;
      const speedValue = document.getElementById('speed-value');
      if (speedValue) {
        speedValue.textContent = 101 - config.speed;
      }
    }
    if (colorPicker && config.color) {
      colorPicker.value = config.color;
    }
    if (color2Picker && config.color2) {
      color2Picker.value = config.color2;
    }
    if (bgColorPicker && config.bgColor) {
      bgColorPicker.value = config.bgColor;
    }
    if (themeSelect && config.theme) {
      themeSelect.value = config.theme;
    }
    if (compareModeCheckbox && config.compareMode !== undefined) {
      compareModeCheckbox.checked = config.compareMode;
    }
    if (syncViewCheckbox && config.syncView !== undefined) {
      syncViewCheckbox.checked = config.syncView;
    }
    if (comparisonModeSelect && config.comparisonMode) {
      comparisonModeSelect.value = config.comparisonMode;
    }
  },
};

/**
 * Create a ConfigManager instance
 * @param {Object} options - ConfigManager options
 * @returns {ConfigManager} ConfigManager instance
 */
export function createConfigManager(options = {}) {
  return new ConfigManager(options);
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingConfig = {
    ConfigManager,
    ConfigUI,
    createConfigManager,
    DEFAULT_CONFIG,
  };
}
