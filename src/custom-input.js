/**
 * Custom Input Module
 * Provides functionality for user-defined digit sequences
 */

// Validation regex patterns
const DIGIT_PATTERN = /^[0-9]+$/;
const VALID_CHAR_PATTERN = /^[0-9.\s,;]+$/;

/**
 * Validate a digit sequence string
 * @param {string} sequence - The digit sequence to validate
 * @returns {Object} ValidationResult { valid: boolean, error?: string, length: number }
 */
export function validateDigitSequence(sequence) {
  if (!sequence || typeof sequence !== 'string') {
    return { valid: false, error: '输入不能为空', length: 0 };
  }

  const trimmed = sequence.trim();

  if (trimmed.length === 0) {
    return { valid: false, error: '输入不能为空', length: 0 };
  }

  // Check if contains only valid characters (digits, spaces, commas, semicolons, dots)
  if (!VALID_CHAR_PATTERN.test(trimmed)) {
    return { valid: false, error: '只能包含数字、空格、逗号、分号和小数点', length: 0 };
  }

  // Extract digits only
  const digitsOnly = trimmed.replace(/\D/g, '');

  if (digitsOnly.length === 0) {
    return { valid: false, error: '未找到有效数字', length: 0 };
  }

  if (digitsOnly.length < 10) {
    return { valid: false, error: '数字序列太短（至少需要 10 位）', length: digitsOnly.length };
  }

  if (digitsOnly.length > 1000000) {
    return { valid: false, error: '数字序列太长（最多支持 1000000 位）', length: digitsOnly.length };
  }

  return { valid: true, length: digitsOnly.length };
}

/**
 * Parse digit sequence string to array of digits
 * @param {string} sequence - The digit sequence string
 * @returns {number[]} Array of digits (0-9)
 */
export function parseDigitSequence(sequence) {
  if (!sequence) {
    return [];
  }

  const trimmed = sequence.trim();
  const digitsOnly = trimmed.replace(/\D/g, '');

  return Array.from(digitsOnly).map(d => parseInt(d, 10));
}

/**
 * Load digits from a text file
 * @param {File} file - The file to load
 * @returns {Promise<{digits: number[], filename: string, success: boolean, error?: string}>}
 */
export function loadDigitsFromFile(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve({ digits: [], filename: '', success: false, error: '文件不存在' });
      return;
    }

    const allowedTypes = ['text/plain', 'text/csv', 'application/json', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/xml'];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(txt|csv|json|xml)$/)) {
      resolve({ digits: [], filename: file.name, success: false, error: '不支持的文件类型' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target.result;
        const digits = parseDigitSequence(content);

        if (digits.length < 10) {
          resolve({ digits: [], filename: file.name, success: false, error: '文件中数字太少（至少需要 10 位）' });
          return;
        }

        resolve({ digits, filename: file.name, success: true });
      } catch (err) {
        resolve({ digits: [], filename: file.name, success: false, error: `文件解析失败: ${err.message}` });
      }
    };
    reader.onerror = () => {
      resolve({ digits: [], filename: file.name, success: false, error: '文件读取失败' });
    };
    reader.readAsText(file);
  });
}

/**
 * Load digits from JSON file (expected format with digits array)
 * @param {File} file - The JSON file to load
 * @returns {Promise<{digits: number[], filename: string, success: boolean, error?: string}>}
 */
export function loadDigitsFromJSONFile(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve({ digits: [], filename: '', success: false, error: '文件不存在' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target.result;
        let data = null;

        // Try to parse JSON
        try {
          data = JSON.parse(content);
        } catch (err) {
          // Try to load as plain digit sequence
          const digits = parseDigitSequence(content);
          if (digits.length >= 10) {
            resolve({ digits, filename: file.name, success: true });
            return;
          }
          resolve({ digits: [], filename: file.name, success: false, error: '不是有效的 JSON 格式' });
          return;
        }

        // Try different JSON structures
        let digits = [];
        if (Array.isArray(data)) {
          // Direct array of digits
          digits = data.filter(d => typeof d === 'number' || (typeof d === 'string' && DIGIT_PATTERN.test(d)))
            .map(d => typeof d === 'number' ? d : parseInt(d, 10));
        } else if (data.digits && Array.isArray(data.digits)) {
          // Object with digits property
          digits = data.digits.filter(d => typeof d === 'number' || (typeof d === 'string' && DIGIT_PATTERN.test(d)))
            .map(d => typeof d === 'number' ? d : parseInt(d, 10));
        } else if (data.path && Array.isArray(data.path)) {
          // Object with path array (extract digits from path points)
          digits = data.path.map(p => p.digit).filter(d => d !== undefined && d !== null);
        }

        if (digits.length < 10) {
          resolve({ digits: [], filename: file.name, success: false, error: 'JSON 中数字太少（至少需要 10 位）' });
          return;
        }

        resolve({ digits, filename: file.name, success: true });
      } catch (err) {
        resolve({ digits: [], filename: file.name, success: false, error: `解析失败: ${err.message}` });
      }
    };
    reader.onerror = () => {
      resolve({ digits: [], filename: file.name, success: false, error: '文件读取失败' });
    };
    reader.readAsText(file);
  });
}

/**
 * Custom digits storage manager
 */
export class CustomDigitsManager {
  constructor(options = {}) {
    this.storageKey = options.storageKey ?? 'piWalkingCustomDigits';
    this.storage = options.storage ?? localStorage;
    this.maxSaved = options.maxSaved ?? 10;
  }

  /**
   * Save a custom digit sequence
   * @param {number[]} digits - Array of digits
   * @param {string} name - Display name for the sequence
   * @param {Object} metadata - Additional metadata
   * @returns {boolean} True if successful
   */
  saveDigits(digits, name = '自定义序列', metadata = {}) {
    if (!Array.isArray(digits) || digits.length < 10) {
      console.warn('Invalid digits array');
      return false;
    }

    try {
      const saved = this.storage.getItem(this.storageKey);
      const sequences = saved ? JSON.parse(saved) : [];

      const newSequence = {
        id: Date.now().toString(),
        name,
        digits,
        digitCount: digits.length,
        createdAt: new Date().toISOString(),
        usageCount: 0,
        metadata: {
          ...metadata,
          source: 'custom-input',
        },
      };

      // Remove duplicates by name
      const filtered = sequences.filter(s => s.name !== name);
      filtered.unshift(newSequence);

      // Keep only maxSaved sequences
      if (filtered.length > this.maxSaved) {
        filtered.length = this.maxSaved;
      }

      this.storage.setItem(this.storageKey, JSON.stringify(filtered));
      return true;
    } catch (e) {
      console.warn('Failed to save custom digits:', e);
      return false;
    }
  }

  /**
   * Get all saved custom digit sequences
   * @returns {Array} Array of saved sequences
   */
  getSavedDigits() {
    try {
      const saved = this.storage.getItem(this.storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.warn('Failed to load saved digits:', e);
      return [];
    }
  }

  /**
   * Load a saved digit sequence by ID
   * @param {string} id - The sequence ID
   * @returns {Object|null} The saved sequence or null if not found
   */
  loadSavedDigits(id) {
    const sequences = this.getSavedDigits();
    const sequence = sequences.find(s => s.id === id);
    if (sequence) {
      sequence.usageCount = (sequence.usageCount || 0) + 1;
      this._updateSequence(sequence);
      return sequence;
    }
    return null;
  }

  /**
   * Delete a saved digit sequence by ID
   * @param {string} id - The sequence ID
   * @returns {boolean} True if successful
   */
  deleteSavedDigits(id) {
    try {
      const saved = this.storage.getItem(this.storageKey);
      if (!saved) {return false;}

      const sequences = JSON.parse(saved);
      const filtered = sequences.filter(s => s.id !== id);

      if (filtered.length === sequences.length) {return false;}

      this.storage.setItem(this.storageKey, JSON.stringify(filtered));
      return true;
    } catch (e) {
      console.warn('Failed to delete saved digits:', e);
      return false;
    }
  }

  /**
   * Export saved sequence to JSON file
   * @param {Object} sequence - The sequence to export
   * @param {string} filename - Filename for export
   */
  exportSequence(sequence, filename = 'custom-digit-sequence') {
    const exportData = {
      metadata: {
        name: sequence.name,
        createdAt: sequence.createdAt,
        digitCount: sequence.digitCount,
        source: 'pi-walking-visualizer',
      },
      digits: sequence.digits,
    };

    const jsonString = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${filename}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Update a saved sequence (usage count or metadata)
   * @param {Object} sequence - The sequence to update
   */
  _updateSequence(sequence) {
    try {
      const saved = this.storage.getItem(this.storageKey);
      if (!saved) {return;}

      const sequences = JSON.parse(saved);
      const idx = sequences.findIndex(s => s.id === sequence.id);
      if (idx !== -1) {
        sequences[idx] = { ...sequences[idx], ...sequence };
        this.storage.setItem(this.storageKey, JSON.stringify(sequences));
      }
    } catch (e) {
      console.warn('Failed to update sequence:', e);
    }
  }

  /**
   * Clear all saved sequences
   * @returns {boolean} True if successful
   */
  clearAll() {
    try {
      this.storage.removeItem(this.storageKey);
      return true;
    } catch (e) {
      console.warn('Failed to clear saved digits:', e);
      return false;
    }
  }
}

/**
 * CustomDigitsUI class for managing the UI elements
 */
export class CustomDigitsUI {
  /**
   * @param {CustomDigitsManager} manager - CustomDigitsManager instance
   */
  constructor(manager) {
    this.manager = manager;
    this.currentInput = null;
    this.fileInput = null;
  }

  /**
   * Create the custom input UI elements
   * @returns {HTMLElement} The created container element
   */
  createUI() {
    const container = document.createElement('div');
    container.className = 'custom-input-section';

    // Toggle button
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'custom-input-toggle touch-target';
    toggleBtn.innerHTML = '<span>📝</span>自定义输入';
    toggleBtn.title = '切换自定义数字输入';
    toggleBtn.addEventListener('click', () => this.toggleInput());

    // Input container (hidden by default)
    const inputContainer = document.createElement('div');
    inputContainer.className = 'custom-input-container';
    inputContainer.style.display = 'none';

    // Input textarea
    const textarea = document.createElement('textarea');
    textarea.id = 'custom-digits-input';
    textarea.className = 'custom-input-textarea touch-target';
    textarea.placeholder = '在此输入数字序列，例如：\n3.1415926535\n或者：\n14159265358979323846';
    textarea.spellcheck = false;
    textarea.addEventListener('input', () => this.validateInput());
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.toggleInput(false);
      }
    });

    // Input actions
    const inputActions = document.createElement('div');
    inputActions.className = 'custom-input-actions';

    // File upload button
    const fileBtn = document.createElement('button');
    fileBtn.className = 'custom-input-file-btn touch-target';
    fileBtn.innerHTML = '<span>📂</span>上传文件';
    fileBtn.title = '从 txt、csv 或 json 文件上传数字';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = 'custom-digits-file-input';
    fileInput.accept = '.txt,.csv,.json';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', (e) => this.handleFileUpload(e));

    fileBtn.addEventListener('click', () => fileInput.click());

    // Load from file button
    const loadFileBtn = document.createElement('button');
    loadFileBtn.className = 'custom-input-load-btn touch-target';
    loadFileBtn.innerHTML = '<span>📄</span>加载文件';
    loadFileBtn.title = '从文件加载数字序列';
    loadFileBtn.addEventListener('click', () => {
      const textarea = document.getElementById('custom-digits-input');
      if (textarea) {
        const content = textarea.value;
        const digits = parseDigitSequence(content);
        if (digits.length >= 10) {
          this.currentInput = digits;
          alert(`已加载 ${digits.length} 位数字`);
        } else {
          alert('数字太少，请输入至少 10 位数字');
        }
      }
    });

    // Save button
    const saveBtn = document.createElement('button');
    saveBtn.className = 'custom-input-save-btn touch-target';
    saveBtn.innerHTML = '<span>💾</span>保存序列';
    saveBtn.title = '保存当前序列到本地存储';
    saveBtn.addEventListener('click', () => this.saveCurrentInput());

    // Clear button
    const clearBtn = document.createElement('button');
    clearBtn.className = 'custom-input-clear-btn touch-target';
    clearBtn.innerHTML = '<span>🗑️</span>清空';
    clearBtn.title = '清空输入框';
    clearBtn.addEventListener('click', () => {
      if (textarea) {textarea.value = '';}
      this.validateInput();
    });

    // Saved sequences list
    const savedContainer = document.createElement('div');
    savedContainer.className = 'custom-input-saved';

    const savedTitle = document.createElement('h4');
    savedTitle.textContent = '已保存的序列';
    savedContainer.appendChild(savedTitle);

    const savedList = document.createElement('ul');
    savedList.className = 'custom-input-saved-list';
    this.updateSavedList(savedList);
    savedContainer.appendChild(savedList);

    // Update saved list button
    const refreshSavedBtn = document.createElement('button');
    refreshSavedBtn.className = 'custom-input-refresh-btn touch-target';
    refreshSavedBtn.textContent = '刷新';
    refreshSavedBtn.addEventListener('click', () => this.updateSavedList(savedList));
    savedContainer.appendChild(refreshSavedBtn);

    inputContainer.appendChild(textarea);
    inputActions.appendChild(fileBtn);
    inputActions.appendChild(fileInput);
    inputActions.appendChild(loadFileBtn);
    inputActions.appendChild(saveBtn);
    inputActions.appendChild(clearBtn);
    inputContainer.appendChild(inputActions);
    inputContainer.appendChild(savedContainer);

    container.appendChild(toggleBtn);
    container.appendChild(inputContainer);

    this.currentInput = textarea;
    this.fileInput = fileInput;

    return container;
  }

  /**
   * Toggle custom input visibility
   * @param {boolean} show - Whether to show the input
   */
  toggleInput(show = null) {
    const container = document.querySelector('.custom-input-container');
    if (!container) {return;}

    const shouldShow = show !== null ? show : container.style.display === 'none';
    container.style.display = shouldShow ? 'block' : 'none';
  }

  /**
   * Validate current input
   */
  validateInput() {
    const textarea = document.getElementById('custom-digits-input');
    if (!textarea) {return;}

    const result = validateDigitSequence(textarea.value);

    if (result.valid) {
      textarea.classList.remove('invalid');
      textarea.classList.add('valid');
    } else {
      textarea.classList.remove('valid');
      textarea.classList.add('invalid');
    }

    return result;
  }

  /**
   * Handle file upload
   * @param {Event} e - Change event
   */
  async handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) {return;}

    const result = await loadDigitsFromFile(file);
    if (result.success) {
      const textarea = document.getElementById('custom-digits-input');
      if (textarea) {
        textarea.value = result.digits.slice(0, 1000).join('') + (result.digits.length > 1000 ? '...' : '');
        textarea.dataset.fullDigits = result.digits.join(',');
        this.currentInput = result.digits;
        this.validateInput();
        alert(`成功加载 ${result.digits.length} 位数字`);
      }
    } else {
      alert(`加载失败: ${result.error}`);
    }

    // Reset file input
    e.target.value = '';
  }

  /**
   * Save current input
   */
  saveCurrentInput() {
    const textarea = document.getElementById('custom-digits-input');
    if (!textarea) {return;}

    const result = this.validateInput();
    if (!result.valid) {
      alert(`无法保存: ${result.error}`);
      return;
    }

    const name = prompt('输入序列名称:', `自定义序列 ${this.manager.getSavedDigits().length + 1}`);
    if (!name) {return;}

    const digitsStr = textarea.dataset.fullDigits || textarea.value.replace(/\D/g, '');
    const digits = parseDigitSequence(digitsStr);

    if (this.manager.saveDigits(digits, name)) {
      alert('序列已保存！');
      const savedList = document.querySelector('.custom-input-saved-list');
      if (savedList) {this.updateSavedList(savedList);}
    } else {
      alert('保存失败');
    }
  }

  /**
   * Update saved sequences list
   * @param {HTMLElement} listElement - The list element to update
   */
  updateSavedList(listElement) {
    const sequences = this.manager.getSavedDigits();
    listElement.innerHTML = '';

    if (sequences.length === 0) {
      listElement.innerHTML = '<li class="no-saved">暂无保存的序列</li>';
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
        const loaded = this.manager.loadSavedDigits(seq.id);
        if (loaded) {
          const textarea = document.getElementById('custom-digits-input');
          if (textarea) {
            textarea.value = loaded.digits.slice(0, 500).join('');
            this.currentInput = loaded.digits;
            this.validateInput();
            alert(`已加载: ${loaded.name}`);
          }
        }
      });

      li.querySelector('.saved-export-btn').addEventListener('click', () => {
        this.manager.exportSequence(seq, `custom-${seq.name}`);
      });

      li.querySelector('.saved-delete-btn').addEventListener('click', () => {
        if (confirm(`确定要删除序列 "${seq.name}" 吗？`)) {
          this.manager.deleteSavedDigits(seq.id);
          this.updateSavedList(listElement);
        }
      });

      listElement.appendChild(li);
    });
  }

  /**
   * Set digits from custom input
   * @param {number[]} digits - Array of digits
   */
  setDigits(digits) {
    this.currentInput = digits;
  }

  /**
   * Get current digits
   * @returns {number[]|null}
   */
  getDigits() {
    if (this.currentInput && Array.isArray(this.currentInput)) {
      return this.currentInput;
    }

    const textarea = document.getElementById('custom-digits-input');
    if (textarea && textarea.dataset.fullDigits) {
      return textarea.dataset.fullDigits.split(',').map(d => parseInt(d, 10));
    }

    if (textarea) {
      return parseDigitSequence(textarea.value);
    }

    return null;
  }
}

/**
 * Create a CustomDigitsManager instance
 * @param {Object} options - Manager options
 * @returns {CustomDigitsManager}
 */
export function createCustomDigitsManager(options = {}) {
  return new CustomDigitsManager(options);
}

/**
 * Create a CustomDigitsUI instance
 * @param {CustomDigitsManager} manager - Manager instance
 * @returns {CustomDigitsUI}
 */
export function createCustomDigitsUI(manager) {
  return new CustomDigitsUI(manager);
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingCustomInput = {
    validateDigitSequence,
    parseDigitSequence,
    loadDigitsFromFile,
    loadDigitsFromJSONFile,
    CustomDigitsManager,
    CustomDigitsUI,
    createCustomDigitsManager,
    createCustomDigitsUI,
  };
}
