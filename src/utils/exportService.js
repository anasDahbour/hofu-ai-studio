// src/utils/exportService.js
// Professional export engine - supports Rotation, Text Shadow, all 6 filters, and scale up to 5x

import { degreesToRadians } from './helpers';

/**
 * Merges the base canvas with overlays into a final export canvas.
 * Supports: rotation, text shadow, all 6 CSS filters, and scale factors up to 5x.
 * 
 * @param {HTMLCanvasElement} editorCanvas - The main editor canvas
 * @param {HTMLImageElement} imageObj - The base image object
 * @param {Object} filterVals - Filter values {brightness, contrast, saturate, hue, blur, sepia}
 * @param {Array} overlays - Overlay objects from React state
 * @param {number} scaleFactor - Scale multiplier (1, 2, 5)
 * @param {boolean} transparentBg - Whether to use transparent background
 * @returns {HTMLCanvasElement} The final merged canvas
 */
export async function mergeToCanvas(editorCanvas, imageObj, filterVals, overlays = [], scaleFactor = 1, transparentBg = false) {
    if (!editorCanvas || !imageObj) return null;

    const expCanvas = document.createElement('canvas');
    expCanvas.width = editorCanvas.width * scaleFactor;
    expCanvas.height = editorCanvas.height * scaleFactor;
    const exCtx = expCanvas.getContext('2d');

    // ─── Background ───
    if (!transparentBg) {
        exCtx.fillStyle = '#ffffff';
        exCtx.fillRect(0, 0, expCanvas.width, expCanvas.height);
    } else {
        exCtx.clearRect(0, 0, expCanvas.width, expCanvas.height);
    }

    // ─── Draw Base Image with ALL 6 filters ───
    exCtx.filter = `brightness(${filterVals.brightness || 100}%) contrast(${filterVals.contrast || 100}%) saturate(${filterVals.saturate || 100}%) hue-rotate(${filterVals.hue || 0}deg) blur(${filterVals.blur || 0}px) sepia(${filterVals.sepia || 0}%)`;
    exCtx.drawImage(imageObj, 0, 0, expCanvas.width, expCanvas.height);
    exCtx.filter = 'none';

    // ─── Draw overlays (sorted by z-index) ───
    const sortedOverlays = [...overlays].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

    for (const ov of sortedOverlays) {
        const x = (ov.x || 0) * scaleFactor;
        const y = (ov.y || 0) * scaleFactor;
        const w = (ov.w || 100) * scaleFactor;
        const h = (ov.h || 100) * scaleFactor;
        const rotation = degreesToRadians(ov.rotation || 0);

        exCtx.globalAlpha = ov.opacity != null ? ov.opacity : 1;

        // Save context and apply rotation around center
        exCtx.save();
        exCtx.translate(x + w / 2, y + h / 2);
        exCtx.rotate(rotation);
        
        const drawX = -w / 2;
        const drawY = -h / 2;

        if (ov.type === 'text') {
            // ─── Text Rendering ───
            const fontSize = (ov.fontSize || 32) * scaleFactor;
            const fontFamily = ov.fontFamily || 'Cairo';
            const fontWeight = ov.bold ? 'bold' : 'normal';
            const fontStyle = ov.italic ? 'italic' : 'normal';
            
            exCtx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
            exCtx.fillStyle = ov.color || '#000000';
            exCtx.textBaseline = 'top';
            exCtx.textAlign = ov.textAlign || 'center';

            // Text Shadow
            if (ov.shadowEnabled && ov.shadowColor) {
                exCtx.shadowColor = ov.shadowColor;
                exCtx.shadowBlur = (ov.shadowBlur || 10) * scaleFactor;
                exCtx.shadowOffsetX = (ov.shadowOffset || 4) * scaleFactor;
                exCtx.shadowOffsetY = (ov.shadowOffset || 4) * scaleFactor;
            } else {
                exCtx.shadowColor = 'transparent';
            }

            const lines = (ov.content || '').split('\n');
            let cy = drawY + (10 * scaleFactor); // padding
            
            // Calculate text x position based on alignment
            let cx;
            if (ov.textAlign === 'center') cx = 0; // center of rotated context
            else if (ov.textAlign === 'left') cx = drawX + (10 * scaleFactor);
            else cx = drawX + w - (10 * scaleFactor); // right

            lines.forEach(line => {
                exCtx.fillText(line, cx, cy);
                cy += fontSize * 1.4;
            });
            
            exCtx.shadowColor = 'transparent';

        } else if (ov.type === 'image' && ov.src) {
            // ─── Image Rendering ───
            try {
                const img = await loadImage(ov.src);
                exCtx.drawImage(img, drawX, drawY, w, h);
            } catch (e) {
                console.warn('Failed to load overlay image for export:', e);
            }
        } else if (ov.type === 'shape') {
            // ─── Shape Rendering ───
            exCtx.fillStyle = ov.bg || '#3b82f6';
            const st = ov.shapeType;
            
            if (st === 'circle') {
                exCtx.beginPath();
                exCtx.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2);
                exCtx.fill();
            } else if (st === 'triangle') {
                exCtx.beginPath();
                exCtx.moveTo(0, drawY);
                exCtx.lineTo(drawX + w, drawY + h);
                exCtx.lineTo(drawX, drawY + h);
                exCtx.fill();
            } else if (st === 'star') {
                exCtx.beginPath();
                exCtx.moveTo(drawX + w * 0.5, drawY);
                exCtx.lineTo(drawX + w * 0.61, drawY + h * 0.35);
                exCtx.lineTo(drawX + w * 0.98, drawY + h * 0.35);
                exCtx.lineTo(drawX + w * 0.68, drawY + h * 0.57);
                exCtx.lineTo(drawX + w * 0.79, drawY + h * 0.91);
                exCtx.lineTo(drawX + w * 0.5, drawY + h * 0.7);
                exCtx.lineTo(drawX + w * 0.21, drawY + h * 0.91);
                exCtx.lineTo(drawX + w * 0.32, drawY + h * 0.57);
                exCtx.lineTo(drawX + w * 0.02, drawY + h * 0.35);
                exCtx.lineTo(drawX + w * 0.39, drawY + h * 0.35);
                exCtx.fill();
            } else {
                // rect (default)
                exCtx.fillRect(drawX, drawY, w, h);
            }
        }
        
        exCtx.restore();
    }

    exCtx.globalAlpha = 1;
    return expCanvas;
}

/**
 * Helper to load an image as a Promise
 */
function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}
