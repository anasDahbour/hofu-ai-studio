// src/api/generate.js
// API integration layer with exponential backoff retry logic
// Routes through backend proxy (server.js) to protect API keys

/**
 * Exponential backoff wrapper for fetch requests.
 * Retries up to 5 times with increasing delays: 1s, 2s, 4s, 8s, 16s
 */
async function fetchWithBackoff(url, options) {
    const delays = [1000, 2000, 4000, 8000, 16000];
    for (let i = 0; i <= delays.length; i++) {
        try {
            const res = await fetch(url, options);
            if (!res.ok) {
                let errMessage = `API Error: ${res.status}`;
                try {
                    const err = await res.json();
                    if (err.error && err.error.message) errMessage = err.error.message;
                    if (err.error && typeof err.error === 'string') errMessage = err.error;
                } catch(e) {}
                throw new Error(errMessage);
            }
            return await res.json();
        } catch (e) {
            if (i === delays.length) throw e;
            console.warn(`API attempt ${i + 1} failed, retrying in ${delays[i]}ms...`, e.message);
            await new Promise(r => setTimeout(r, delays[i]));
        }
    }
}

/**
 * Call Gemini 2.5 Flash Vision API through the backend proxy.
 * Sends an image + text prompt, receives a processed image back.
 * 
 * @param {string} prompt - The text instruction for the AI
 * @param {string} b64 - Base64-encoded image data (without prefix)
 * @returns {string|null} Base64 response image, or null
 */
export async function generateVision(prompt, b64) {
    const data = await fetchWithBackoff(`/api/gemini-vision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                role: "user",
                parts: [
                    { text: prompt },
                    { inlineData: { mimeType: "image/jpeg", data: b64 } }
                ]
            }],
            generationConfig: { responseModalities: ["IMAGE"] }
        })
    });
    
    const imageBase64 = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
    if (!imageBase64) throw new Error("لم يتم إرجاع صورة. تأكد أن مفتاح API الخاص بك يدعم هذا الإجراء.");
    return imageBase64;
}

/**
 * Call Imagen API through the backend proxy.
 * Generates a sticker image from a text prompt.
 * 
 * @param {string} prompt - Description of the sticker to generate
 * @returns {string|null} Base64 response image, or null
 */
export async function generateSticker(prompt) {
    const data = await fetchWithBackoff(`/api/imagen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            instances: {
                prompt: prompt + ", isolated on pure solid green background (#00FF00), sticker style"
            },
            parameters: { sampleCount: 1 }
        })
    });
    
    const b64 = data.predictions?.[0]?.bytesBase64Encoded;
    if (!b64) throw new Error("لم يتم إرجاع صورة للملصق.");
    return b64;
}
