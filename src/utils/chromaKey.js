// src/utils/chromaKey.js
// Professional Chroma Key (Green Screen) removal utility

export function makeGreenTransparent(imgSourceB64, similarity = 0.45) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas');
            c.width = img.width; c.height = img.height;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const imgData = ctx.getImageData(0, 0, c.width, c.height);
            const data = imgData.data;

            // --- Professional Chroma Key Settings ---
            const smoothness = 0.08; // Edge smoothing feathering
            const spill = 0.1;       // Strength of green halo removal

            for (let i = 0; i < data.length; i += 4) {
                const r = data[i] / 255;
                const g = data[i + 1] / 255;
                const b = data[i + 2] / 255;

                // 1. Calculate color distance (Greenness metric)
                const greenness = g - Math.max(r, b);
                
                // 2. Determine Alpha
                let alpha = 1.0;
                if (greenness > similarity) {
                    alpha = 0;
                } else if (greenness > similarity - smoothness) {
                    alpha = 1.0 - (greenness - (similarity - smoothness)) / smoothness;
                }

                // 3. Spill Suppression (De-spilling)
                const spillFactor = Math.max(0, g - Math.max(r, b)) * 1.5;
                if (spillFactor > 0) {
                    const avgOther = (r + b) / 2;
                    data[i + 1] = Math.min(data[i + 1], avgOther * 255 + (1 - spill) * 20);
                }

                data[i + 3] = Math.round(alpha * 255);
            }

            ctx.putImageData(imgData, 0, 0);
            resolve(c.toDataURL('image/png'));
        };
        img.src = imgSourceB64.startsWith('data:') ? imgSourceB64 : `data:image/jpeg;base64,${imgSourceB64}`;
    });
}
