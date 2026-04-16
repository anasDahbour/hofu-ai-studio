// src/utils/helpers.js
// Shared utility functions used across the application

/**
 * Converts RGB color string to Hex format.
 * @param {string} rgb - RGB color string like "rgb(255, 0, 0)"
 * @returns {string} Hex color string like "#ff0000"
 */
export function rgb2hex(rgb) {
    if (!rgb) return '#000000';
    if (rgb.startsWith('#')) return rgb;
    const rgbMatch = rgb.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    if (!rgbMatch) return rgb;
    const hex = (x) => ('0' + parseInt(x).toString(16)).slice(-2);
    return '#' + hex(rgbMatch[1]) + hex(rgbMatch[2]) + hex(rgbMatch[3]);
}

/**
 * Clamp a number between min and max values.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

/**
 * Generate a unique ID for overlays.
 * @param {string} prefix - Prefix string
 * @returns {string}
 */
export function generateId(prefix = 'ov') {
    return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

/**
 * Degrees to Radians conversion.
 * @param {number} degrees
 * @returns {number}
 */
export function degreesToRadians(degrees) {
    return degrees * (Math.PI / 180);
}
