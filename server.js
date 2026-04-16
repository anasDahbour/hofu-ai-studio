// server.js
// HoFu AI Backend API Proxy Server
// Protects API keys and provides retry logic for AI services

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const API_KEY = process.env.GEMINI_API_KEY || 'YOUR_API_KEY_HERE';

// ─── Retry wrapper with exponential backoff ───
async function fetchWithRetry(url, options, maxRetries = 3) {
    const fetch = (await import('node-fetch')).default;
    const delays = [1000, 3000, 6000];
    
    for (let i = 0; i <= maxRetries; i++) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout
            
            const response = await fetch(url, { ...options, signal: controller.signal });
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                const errMsg = errData.error?.message || `API Error ${response.status}`;
                if (response.status === 429 || response.status >= 500) {
                    // Retryable errors
                    if (i < maxRetries) {
                        console.warn(`🔄 Retry ${i + 1}/${maxRetries} after ${delays[i]}ms: ${errMsg}`);
                        await new Promise(r => setTimeout(r, delays[i]));
                        continue;
                    }
                }
                throw new Error(errMsg);
            }
            
            return await response.json();
        } catch (e) {
            if (e.name === 'AbortError') {
                throw new Error('Request timed out after 60 seconds');
            }
            if (i === maxRetries) throw e;
            console.warn(`🔄 Retry ${i + 1}/${maxRetries}: ${e.message}`);
            await new Promise(r => setTimeout(r, delays[i]));
        }
    }
}

// ─── Gemini 2.5 Flash Vision API ───
app.post('/api/gemini-vision', async (req, res) => {
    try {
        console.log('📸 Processing Gemini Vision request...');
        const data = await fetchWithRetry(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent?key=${API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(req.body)
            }
        );
        console.log('✅ Gemini Vision response received');
        res.json(data);
    } catch (e) {
        console.error("❌ Gemini API Error:", e.message);
        res.status(500).json({ error: e.message });
    }
});

// ─── Imagen 4.0 API ───
app.post('/api/imagen', async (req, res) => {
    try {
        console.log('🎨 Processing Imagen request...');
        const data = await fetchWithRetry(
            `https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(req.body)
            }
        );
        console.log('✅ Imagen response received');
        res.json(data);
    } catch (e) {
        console.error("❌ Imagen API Error:", e.message);
        res.status(500).json({ error: e.message });
    }
});

// ─── Health Check Endpoint ───
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), apiKeySet: API_KEY !== 'YOUR_API_KEY_HERE' });
});

// ─── Serve Frontend in Production ───
// This is critical for Render.com deployment
app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`\n✅ HoFu API Server is running on http://localhost:${PORT}`);
    console.log(`🔒 API Key: ${API_KEY ? 'SET ✓' : 'MISSING ✗'}`);
    console.log(`📡 Endpoints: /api/gemini-vision, /api/imagen, /api/health\n`);
});
