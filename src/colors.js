/**
 * Theme Colors Configuration
 * Centralized color configuration for light and dark themes
 */

// Light theme colors
export const LIGHT_THEME = {
  primary: '#3498db',
  secondary: '#2c3e50',
  accent: '#e74c3c',
  background: '#ffffff',
  panelBg: '#f8f9fa',
  text: '#333333',
  border: '#dee2e6',
  shadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
  canvas: {
    background: '#ffffff',
    grid: '#e9ecef',
    path: '#3498db',
    startPoint: '#e74c3c',
  },
  ui: {
    panelBg: '#f8f9fa',
    borderColor: '#dee2e6',
    buttonBg: '#3498db',
    buttonHoverBg: '#2980b9',
    buttonText: '#ffffff',
    inputBg: '#ffffff',
    inputText: '#333333',
  },
  stats: {
    bg: '#f8f9fa',
    label: '#2c3e50',
    value: '#3498db',
  },
  distribution: {
    bg: '#ffffff',
    bar: '#3498db',
    barAccent: '#e74c3c',
  },
};

// Dark theme colors
export const DARK_THEME = {
  primary: '#4da6ff',
  secondary: '#5d7090',
  accent: '#ff6b6b',
  background: '#1a1a2e',
  panelBg: '#16213e',
  text: '#e0e0e0',
  border: '#2d3748',
  shadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
  canvas: {
    background: '#1a1a2e',
    grid: '#2d3748',
    path: '#4da6ff',
    startPoint: '#ff6b6b',
  },
  ui: {
    panelBg: '#16213e',
    borderColor: '#2d3748',
    buttonBg: '#2d3748',
    buttonHoverBg: '#4a5568',
    buttonText: '#e0e0e0',
    inputBg: '#1a1a2e',
    inputText: '#e0e0e0',
  },
  stats: {
    bg: '#16213e',
    label: '#a0a0b0',
    value: '#4da6ff',
  },
  distribution: {
    bg: '#1a1a2e',
    bar: '#4da6ff',
    barAccent: '#ff6b6b',
  },
};

// Color mapping for number distribution (亮色和暗色都适用)
export const NUMBER_COLORS = {
  0: '#3498db', // Blue
  1: '#e74c3c', // Red
  2: '#2ecc71', // Green
  3: '#9b59b6', // Purple
  4: '#f39c12', // Orange
  5: '#1abc9c', // Teal
  6: '#34495e', // Dark Blue
  7: '#e67e22', // Carrot
  8: '#95a5a6', // Silver
  9: '#8e44ad', // Wisteria
};

// Color mapping for angle distribution bins (0-360 degrees)
export const ANGLE_COLORS = {
  gradient: ['#3498db', '#9b59b6', '#e74c3c', '#f39c12', '#2ecc71'],
};

// Export theme colors based on theme name
export function getThemeColors(themeName) {
  if (themeName === 'dark') {
    return { ...DARK_THEME, numberColors: NUMBER_COLORS, angleColors: ANGLE_COLORS };
  }
  return { ...LIGHT_THEME, numberColors: NUMBER_COLORS, angleColors: ANGLE_COLORS };
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.PiWalkingColors = {
    LIGHT_THEME,
    DARK_THEME,
    NUMBER_COLORS,
    ANGLE_COLORS,
    getThemeColors,
  };
}
