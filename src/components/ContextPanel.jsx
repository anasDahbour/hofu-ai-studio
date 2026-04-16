// src/components/ContextPanel.jsx
// Complete context panel with all tools from the original monolithic file

import React, { useState } from 'react';
import { useEditor } from '../context/EditorContext';
import { generateVision, generateSticker } from '../api/generate';
import { makeGreenTransparent } from '../utils/chromaKey';

export default function ContextPanel() {
    const { 
        imageObj, isBlankCanvas, currentMode, 
        filterVals, setFilterVals, addOverlay, 
        brushSize, setBrushSize, paths, setPaths,
        activeOverlayId, overlays, updateOverlay,
        showLoading, hideLoading, showMessage,
        updateBaseImage, saveHistory
    } = useEditor();

    const [prompt, setPrompt] = useState("");

    const isEditorActive = imageObj || isBlankCanvas;
    if (!isEditorActive) return null;

    // Get active overlay object
    const activeOverlay = overlays.find(o => o.id === activeOverlayId);

    // ─── AI Processing ───
    const handleAIProcess = async (type) => {
        showLoading("جاري الاتصال بمعالجات Gemini 2.5 Flash...");
        try {
            if (type === 'erase') {
                if (paths.length === 0) {
                    showMessage("تنبيه", "حدد العنصر بالممحاة أولاً", "error");
                    hideLoading();
                    return;
                }
                const canvas = document.getElementById('editor-canvas');
                const b64 = canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
                
                const response = await generateVision(
                    "Remove the objects highlighted in pink/magenta completely. Fill the area naturally to match the surrounding background.", 
                    b64
                );
                
                if (response) {
                    updateBaseImage(`data:image/jpeg;base64,${response}`);
                    showMessage('تم', 'تمت المعالجة بنجاح!', 'success');
                } else {
                    showMessage('عذراً', 'الذكاء الاصطناعي لم يرجع صورة', 'error');
                }
            } else if (type === 'bg-remove') {
                const canvas = document.getElementById('editor-canvas');
                const b64 = canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
                
                const bgPrompt = "Extract the main subject with extreme precision. Replace the entire background with a perfectly flat, non-reflective, pure solid bright green color (#00FF00). Ensure the green background is 100% uniform with NO shadows, NO textures, and NO gradients. Preserve the fine details of the subject's edges.";
                const response = await generateVision(bgPrompt, b64);
                
                if (response) {
                    const transparentPng = await makeGreenTransparent(response);
                    updateBaseImage(transparentPng);
                    showMessage('نجاح', 'تمت إزالة الخلفية بجودة مذهلة', 'success');
                } else {
                    showMessage('خطأ', 'فشل العزل', 'error');
                }
            } else if (type === 'sticker') {
                if (!prompt.trim()) {
                    showMessage("تنبيه", "اكتب وصفاً للملصق أولاً", "error");
                    hideLoading();
                    return;
                }
                const responseBase64 = await generateSticker(prompt);
                if (!responseBase64) throw new Error("لم يتم إرجاع صورة للملصق.");
                const transparentB64 = await makeGreenTransparent(responseBase64);
                
                addOverlay({
                    type: 'image',
                    src: transparentB64,
                    w: 300, h: 300
                });
                showMessage('نجاح', 'تم إضافة الملصق مفرغاً!', 'success');
            } else if (type === 'overlay-bg-remove') {
                if (!activeOverlay || activeOverlay.type !== 'image') return;
                
                // Get the overlay image as base64
                const imgEl = document.querySelector(`#${activeOverlayId} img`);
                if (!imgEl) return;
                
                let b64;
                try {
                    const tmpC = document.createElement('canvas');
                    tmpC.width = imgEl.naturalWidth || 300;
                    tmpC.height = imgEl.naturalHeight || 300;
                    const tCtx = tmpC.getContext('2d');
                    tCtx.fillStyle = '#ffffff';
                    tCtx.fillRect(0, 0, tmpC.width, tmpC.height);
                    tCtx.drawImage(imgEl, 0, 0);
                    b64 = tmpC.toDataURL('image/jpeg').split(',')[1];
                } catch(err) {
                    showMessage('خطأ', 'لا يمكن معالجة هذه الصورة', 'error');
                    hideLoading();
                    return;
                }

                const bgPrompt = "Extract the main subject exactly. Replace the entire background with pure solid bright green color (#00FF00). Do not leave any original background. Make sure the background is completely green.";
                const response = await generateVision(bgPrompt, b64);
                
                if (response) {
                    const transparentPng = await makeGreenTransparent(response);
                    updateOverlay(activeOverlayId, { src: transparentPng });
                    showMessage('نجاح', 'أصبح الملصق مفرغاً وشفافاً!', 'success');
                }
            }
        } catch(e) {
            console.error(e);
            showMessage("فشل الاتصال", e.message || "تأكد من اتصالك بالإنترنت وأن الخادم الخلفي يعمل", "error");
        } finally {
            hideLoading();
            setPrompt("");
        }
    };

    // ─── Image Upload Handler ───
    const handleImageUpload = (e) => {
        const file = e.target.files?.[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const max = 300;
                let w = img.width, h = img.height;
                if(w > max) { h = h * (max/w); w = max; }
                if(h > max) { w = w * (max/h); h = max; }
                addOverlay({ type: 'image', src: img.src, w, h });
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
        e.target.value = null;
    };

    // ─── Filter Change Handler ───
    const handleFilterChange = (key, value) => {
        setFilterVals(f => ({ ...f, [key]: value }));
    };

    // ─── Filter Unit Helper ───
    const getUnit = (key) => key === 'hue' ? 'deg' : (key === 'blur' ? 'px' : '%');

    return (
        <aside className="context-panel pb-[150px]">
            
            {/* ═══ ERASE MODE ═══ */}
            <div style={{ display: currentMode === 'erase' ? 'block' : 'none' }}>
                <h3 className="font-extrabold text-blue-900 text-lg mb-4">تحديد ومسح العيوب</h3>
                <p className="text-xs text-blue-700 bg-blue-50 p-3 rounded-xl font-bold mb-4">
                    لوّن ما تريد مسحه، وسيقوم الذكاء الاصطناعي بإخفائه وترميم مكانه.
                </p>
                <div className="mb-4">
                    <label className="block text-sm font-bold text-gray-600 mb-2">حجم الفرشاة ({brushSize}px)</label>
                    <input 
                        type="range" min="5" max="150" 
                        value={brushSize} 
                        onChange={e => setBrushSize(parseInt(e.target.value))} 
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none accent-blue-600 cursor-pointer" 
                    />
                </div>
                <button 
                    onClick={() => { setPaths([]); }}
                    className="w-full py-2 text-red-600 bg-white border border-gray-200 rounded-lg font-bold text-xs hover:bg-red-50 mb-3"
                >
                    مسح التحديد الحالي
                </button>
                <button 
                    onClick={() => handleAIProcess('erase')}
                    className="w-full flex justify-center items-center gap-2 bg-blue-600 text-white p-3 rounded-xl font-bold shadow-md hover:bg-blue-700 transition"
                >
                    <svg className="w-4 h-4 ai-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                    حذف بذكاء
                </button>
            </div>

            {/* ═══ BG REMOVE MODE ═══ */}
            <div style={{ display: currentMode === 'bg-remove' ? 'block' : 'none' }}>
                <h3 className="font-extrabold text-blue-900 text-lg mb-4">العزل وإزالة الخلفية</h3>
                <p className="text-xs text-purple-700 bg-purple-50 p-3 rounded-xl font-bold mb-4">
                    عزل احترافي للصور، إزالة الخلفية وجعلها شفافة تماماً.
                </p>
                <button 
                    onClick={() => handleAIProcess('bg-remove')}
                    className="w-full flex justify-center items-center gap-2 bg-purple-600 text-white p-3 rounded-xl font-bold shadow-md hover:bg-purple-700"
                >
                    <svg className="w-4 h-4 ai-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                    عزل الخلفية
                </button>
            </div>

            {/* ═══ TEXT MODE ═══ */}
            <div style={{ display: currentMode === 'text' ? 'block' : 'none' }}>
                <h3 className="font-extrabold text-blue-900 text-lg mb-4">إدراج النصوص وتعديلها</h3>
                <button 
                    onClick={() => addOverlay({ type:'text', content:'نص احترافي', fontSize:80, color:'#000000', fontFamily:'Cairo' })} 
                    className="bg-gray-900 text-white p-3 rounded-xl font-bold shadow-md hover:bg-black w-full mb-4"
                >
                    + إضافة نص
                </button>
                
                {/* Text Properties (shown when text overlay is active) */}
                {activeOverlay?.type === 'text' && (
                    <div className="flex flex-col gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                        <div>
                            <label className="text-sm font-bold text-gray-600">الخط العربي</label>
                            <select 
                                value={activeOverlay.fontFamily || 'Cairo'} 
                                onChange={e => updateOverlay(activeOverlayId, { fontFamily: e.target.value })}
                                className="w-full border-2 border-gray-200 rounded-xl p-2 outline-none focus:border-blue-500 font-bold mt-1"
                            >
                                <option value="Cairo">Cairo (كايرو)</option>
                                <option value="Tajawal">Tajawal (تجوال)</option>
                                <option value="Almarai">Almarai (المراعي)</option>
                                <option value="Amiri">Amiri (أميري)</option>
                                <option value="Changa">Changa (تشانجا)</option>
                            </select>
                        </div>
                        
                        <div className="flex gap-2 items-end">
                            <div className="flex-1">
                                <label className="text-xs font-bold text-gray-600">اللون</label>
                                <input 
                                    type="color" 
                                    value={activeOverlay.color || '#000000'}
                                    onChange={e => updateOverlay(activeOverlayId, { color: e.target.value })}
                                    className="w-full h-10 rounded-xl cursor-pointer border-2 border-gray-200 p-0.5 mt-1"
                                />
                            </div>
                            <div className="flex flex-1 gap-1">
                                <button 
                                    onClick={() => updateOverlay(activeOverlayId, { bold: !activeOverlay.bold })}
                                    className={`flex-1 p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 font-bold text-gray-800 ${activeOverlay.bold ? 'bg-gray-200' : ''}`}
                                    title="عريض"
                                >B</button>
                                <button 
                                    onClick={() => updateOverlay(activeOverlayId, { italic: !activeOverlay.italic })}
                                    className={`flex-1 p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 italic text-gray-800 ${activeOverlay.italic ? 'bg-gray-200' : ''}`}
                                    title="مائل"
                                >I</button>
                            </div>
                        </div>
                        
                        <div>
                            <label className="text-xs font-bold text-gray-600 flex justify-between">
                                <span>الحجم</span> <span>{activeOverlay.fontSize || 80}px</span>
                            </label>
                            <input 
                                type="range" min="10" max="400" 
                                value={activeOverlay.fontSize || 80}
                                onChange={e => updateOverlay(activeOverlayId, { fontSize: parseInt(e.target.value) })}
                                className="w-full h-2 bg-gray-200 rounded-lg appearance-none accent-blue-600 mt-1"
                            />
                        </div>

                        {/* Text Shadow Controls */}
                        <div className="p-3 bg-white rounded-xl border border-gray-200 flex flex-col gap-2">
                            <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                <input 
                                    type="checkbox" 
                                    checked={activeOverlay.shadowEnabled || false}
                                    onChange={e => updateOverlay(activeOverlayId, { shadowEnabled: e.target.checked })}
                                    className="w-4 h-4 accent-blue-600"
                                /> تفعيل الظل (Shadow)
                            </label>
                            {activeOverlay.shadowEnabled && (
                                <div className="flex flex-col gap-2">
                                    <input 
                                        type="color" 
                                        value={activeOverlay.shadowColor || '#000000'}
                                        onChange={e => updateOverlay(activeOverlayId, { shadowColor: e.target.value })}
                                        className="w-full h-8 rounded-lg cursor-pointer border border-gray-300 p-0.5"
                                    />
                                    <div className="flex gap-2">
                                        <div className="flex-1">
                                            <span className="text-[10px] text-gray-500">تمويه</span>
                                            <input 
                                                type="range" min="0" max="50" 
                                                value={activeOverlay.shadowBlur || 10}
                                                onChange={e => updateOverlay(activeOverlayId, { shadowBlur: parseInt(e.target.value) })}
                                                className="w-full h-1.5 bg-gray-300 rounded-full accent-gray-700"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <span className="text-[10px] text-gray-500">مسافة</span>
                                            <input 
                                                type="range" min="-20" max="20" 
                                                value={activeOverlay.shadowOffset || 4}
                                                onChange={e => updateOverlay(activeOverlayId, { shadowOffset: parseInt(e.target.value) })}
                                                className="w-full h-1.5 bg-gray-300 rounded-full accent-gray-700"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* ═══ IMAGE MODE ═══ */}
            <div style={{ display: currentMode === 'image' ? 'block' : 'none' }}>
                <h3 className="font-extrabold text-blue-900 text-lg mb-4">إضافة طبقات وملصقات</h3>
                <label className="cursor-pointer flex flex-col items-center gap-2 bg-white border-2 border-dashed border-gray-300 hover:border-blue-500 p-5 rounded-xl text-center transition-colors">
                    <div className="bg-blue-50 text-blue-600 p-2 rounded-full">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                    </div>
                    <span className="font-bold text-sm text-gray-700">تحميل صورة/ملصق</span>
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                </label>

                {/* Overlay BG Remove button */}
                {activeOverlay?.type === 'image' && (
                    <button 
                        onClick={() => handleAIProcess('overlay-bg-remove')}
                        className="w-full mt-4 flex justify-center items-center gap-2 bg-gradient-to-r from-purple-500 to-indigo-500 text-white p-2.5 rounded-xl font-bold text-xs shadow-sm hover:shadow-md"
                    >
                        <svg className="w-4 h-4 ai-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path></svg>
                        إزالة خلفية الملصق
                    </button>
                )}
            </div>

            {/* ═══ AI STICKER MODE ═══ */}
            <div style={{ display: currentMode === 'ai-sticker' ? 'block' : 'none' }}>
                <h3 className="font-extrabold text-blue-900 text-lg mb-4">صناعة الستيكرات (AI)</h3>
                <textarea 
                    rows="3" 
                    placeholder="وصف الملصق (مثال: شعار دائري ذهبي 3D)"
                    value={prompt}
                    onChange={e => setPrompt(e.target.value)}
                    className="w-full p-3 border-2 border-gray-200 rounded-xl text-sm focus:border-orange-500 outline-none resize-none"
                ></textarea>
                <button 
                    onClick={() => handleAIProcess('sticker')}
                    className="mt-3 w-full flex justify-center items-center gap-2 bg-orange-500 text-white p-3 rounded-xl font-bold shadow-md hover:bg-orange-600"
                >
                    <svg className="w-4 h-4 ai-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
                    توليد ذكي
                </button>
            </div>

            {/* ═══ SHAPES MODE ═══ */}
            <div style={{ display: currentMode === 'shapes' ? 'block' : 'none' }}>
                <h3 className="font-extrabold text-blue-900 text-lg mb-4">الأشكال الهندسية</h3>
                <div className="grid grid-cols-3 gap-2 mb-4">
                    <button onClick={() => addOverlay({ type:'shape', shapeType:'rect', w:200, h:200, bg:'#2563eb' })} className="flex flex-col items-center p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">
                        <div className="w-6 h-6 bg-gray-700 mb-1 rounded-sm"></div>
                        <span className="text-[10px] font-bold">مربع</span>
                    </button>
                    <button onClick={() => addOverlay({ type:'shape', shapeType:'circle', w:200, h:200, bg:'#2563eb' })} className="flex flex-col items-center p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">
                        <div className="w-6 h-6 bg-gray-700 mb-1 rounded-full"></div>
                        <span className="text-[10px] font-bold">دائرة</span>
                    </button>
                    <button onClick={() => addOverlay({ type:'shape', shapeType:'triangle', w:200, h:200, bg:'#2563eb' })} className="flex flex-col items-center p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">
                        <div className="w-6 h-6 bg-gray-700 mb-1" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }}></div>
                        <span className="text-[10px] font-bold">مثلث</span>
                    </button>
                    <button onClick={() => addOverlay({ type:'shape', shapeType:'star', w:200, h:200, bg:'#2563eb' })} className="flex flex-col items-center p-2 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">
                        <div className="w-6 h-6 bg-gray-700 mb-1" style={{ clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' }}></div>
                        <span className="text-[10px] font-bold">نجمة</span>
                    </button>
                </div>

                {/* Shape color when active shape */}
                {activeOverlay?.type === 'shape' && (
                    <div>
                        <label className="text-sm font-bold text-gray-600">لون الشكل</label>
                        <input 
                            type="color" 
                            value={activeOverlay.bg || '#2563eb'}
                            onChange={e => updateOverlay(activeOverlayId, { bg: e.target.value })}
                            className="w-full h-10 rounded-xl border-2 border-gray-200 p-0.5 mt-1"
                        />
                    </div>
                )}
            </div>

            {/* ═══ FILTERS MODE (ALL 6 FILTERS) ═══ */}
            <div style={{ display: currentMode === 'filters' ? 'block' : 'none' }}>
                <h3 className="font-extrabold text-blue-900 text-lg mb-4">تعديل الألوان والفلاتر</h3>
                <div className="grid grid-cols-2 gap-4">
                    {[
                        { key: 'brightness', label: 'الإضاءة', min: 0, max: 200 },
                        { key: 'contrast',   label: 'التباين',  min: 0, max: 200 },
                        { key: 'saturate',   label: 'التشبع',   min: 0, max: 200 },
                        { key: 'hue',        label: 'تغيير اللون', min: 0, max: 360 },
                        { key: 'blur',       label: 'تمويه (Blur)', min: 0, max: 20 },
                        { key: 'sepia',      label: 'تعتيق (Sepia)', min: 0, max: 100 },
                    ].map(f => (
                        <div key={f.key}>
                            <div className="flex justify-between mb-1">
                                <span className="text-xs font-bold text-gray-600">{f.label}</span>
                                <span className="text-[10px] text-gray-400">{filterVals[f.key]}{getUnit(f.key)}</span>
                            </div>
                            <input 
                                type="range" 
                                min={f.min} 
                                max={f.max} 
                                value={filterVals[f.key]}
                                onChange={e => handleFilterChange(f.key, parseInt(e.target.value))}
                                className={`w-full h-1.5 rounded-lg appearance-none accent-blue-500 ${f.key === 'hue' ? 'bg-gradient-to-r from-red-500 via-green-500 to-blue-500' : 'bg-gray-200'}`}
                            />
                        </div>
                    ))}
                </div>
                <button 
                    onClick={() => setFilterVals({ brightness: 100, contrast: 100, saturate: 100, hue: 0, blur: 0, sepia: 0 })}
                    className="w-full py-3 mt-6 border border-gray-300 rounded-xl text-gray-600 font-bold hover:bg-gray-50 transition-colors"
                >
                    إعادة ضبط الألوان
                </button>
            </div>

            {/* ═══ GLOBAL OVERLAY PROPERTIES ═══ */}
            {activeOverlay && (
                <div className="mt-6 pt-4 border-t border-gray-200">
                    <h4 className="text-[11px] font-extrabold text-indigo-600 mb-3 uppercase tracking-wider">خصائص الطبقة المحددة</h4>
                    <label className="text-xs font-bold text-gray-600 mb-1 block">الشفافية (Opacity)</label>
                    <input 
                        type="range" min="0.1" max="1" step="0.05" 
                        value={activeOverlay.opacity || 1}
                        onChange={e => updateOverlay(activeOverlayId, { opacity: parseFloat(e.target.value) })}
                        className="w-full h-2 bg-indigo-100 rounded-lg appearance-none accent-indigo-600"
                    />
                </div>
            )}
        </aside>
    );
}
