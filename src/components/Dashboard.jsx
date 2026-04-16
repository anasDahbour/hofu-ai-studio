// src/components/Dashboard.jsx
// Professional dashboard with upload, blank canvas presets, draft recovery, and footer

import React, { useState, useEffect } from 'react';
import { useEditor } from '../context/EditorContext';

export default function Dashboard() {
    const { 
        imageObj, 
        isBlankCanvas,
        initCanvas,
        showMessage 
    } = useEditor();
    
    const [customWidth, setCustomWidth] = useState(1080);
    const [customHeight, setCustomHeight] = useState(1080);
    const [hasDraft, setHasDraft] = useState(false);

    const isEditorActive = imageObj || isBlankCanvas;

    // Check for drafts on mount
    useEffect(() => {
        setHasDraft(!!localStorage.getItem('hofu_draft'));
    }, []);
    
    if (isEditorActive) return null;

    // ─── Start blank canvas (creates a real white Image so canvas renders) ───
    const startNewCanvas = (w, h) => {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = w;
        tempCanvas.height = h;
        const ctx = tempCanvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        
        const img = new Image();
        img.onload = () => initCanvas(img, true);
        img.src = tempCanvas.toDataURL('image/png');
    };

    // ─── Handle image upload ───
    const handleUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showMessage("خطأ", "صيغة غير مدعومة. الرجاء اختيار صورة.", "error");
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => initCanvas(img, false);
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    };

    // ─── Load draft from localStorage ───
    const loadDraft = () => {
        const draft = localStorage.getItem('hofu_draft');
        if (!draft) {
            showMessage("عذراً", "لا يوجد مسودة محفوظة حالياً.", "error");
            return;
        }
        const img = new Image();
        img.onload = () => {
            initCanvas(img, false);
            showMessage("أهلاً بك", "تم استرجاع المسودة", "success");
        };
        img.src = draft;
    };

    // ─── Delete draft ───
    const deleteDraft = () => {
        localStorage.removeItem('hofu_draft');
        setHasDraft(false);
        showMessage("تم", "تم حذف المسودة", "info");
    };

    // ─── Social media preset handler ───
    const applyPreset = (w, h) => {
        setCustomWidth(w);
        setCustomHeight(h);
    };

    return (
        <section className="flex-grow flex flex-col items-center p-8 overflow-y-auto">
            <div className="w-full max-w-6xl mx-auto">
                
                {/* ─── Hero Section ─── */}
                <div className="text-center mb-10">
                    <h1 className="text-4xl sm:text-6xl font-extrabold text-gray-900 mb-4 tracking-tight">
                        أطلق العنان لخيالك مع <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">HoFu</span>
                    </h1>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        محرر الذكاء الاصطناعي الأقوى لعام 2026. تعديل، مسح، دمج، وتوليد في مكان واحد.
                    </p>
                </div>

                {/* ─── Main Grid ─── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    
                    {/* Upload Panel */}
                    <div className="glass rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-transform hover:-translate-y-1">
                        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm border border-blue-100">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">تعديل صورة من جهازك</h3>
                        <p className="text-gray-500 mb-6">ارفع صورتك للبدء بإزالة الخلفية أو العيوب.</p>
                        <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg transition-colors w-full sm:w-auto">
                            تصفح الصور
                            <input type="file" className="hidden" accept="image/jpeg, image/png, image/webp" onChange={handleUpload} />
                        </label>
                    </div>

                    {/* Blank Canvas */}
                    <div className="glass rounded-3xl p-8 flex flex-col transition-transform hover:-translate-y-1">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shadow-sm border border-indigo-100">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                            </div>
                            <h3 className="text-2xl font-bold text-gray-800">مساحة عمل مفرغة (شفافة)</h3>
                        </div>
                        
                        {/* Social Media Presets */}
                        <div className="bg-white/60 p-4 rounded-2xl border border-white mb-6">
                            <p className="text-sm font-bold text-gray-600 mb-3 text-center">أبعاد سريعة (سوشيال ميديا)</p>
                            <div className="flex flex-wrap gap-2 justify-center">
                                <button onClick={() => applyPreset(1080, 1920)} className="bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold py-2 px-3 rounded-lg border border-gray-200 shadow-sm transition-all active:scale-95">📱 سناب/ريلز</button>
                                <button onClick={() => applyPreset(1080, 1080)} className="bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold py-2 px-3 rounded-lg border border-gray-200 shadow-sm transition-all active:scale-95">📸 انستقرام</button>
                                <button onClick={() => applyPreset(1920, 1080)} className="bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold py-2 px-3 rounded-lg border border-gray-200 shadow-sm transition-all active:scale-95">📺 يوتيوب</button>
                                <button onClick={() => applyPreset(1500, 500)} className="bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold py-2 px-3 rounded-lg border border-gray-200 shadow-sm transition-all active:scale-95">🐦 غلاف X</button>
                            </div>
                        </div>

                        {/* Custom dimensions */}
                        <div className="flex flex-col sm:flex-row items-center gap-3">
                            <div className="flex items-center gap-2 w-full bg-white/70 p-2 rounded-xl border border-white shadow-inner">
                                <input 
                                    type="number" placeholder="العرض" 
                                    value={customWidth}
                                    onChange={e => setCustomWidth(parseInt(e.target.value) || 100)}
                                    className="w-1/2 p-2 bg-transparent text-center font-bold text-gray-700 focus:outline-none" 
                                />
                                <span className="text-gray-400 font-bold">×</span>
                                <input 
                                    type="number" placeholder="الطول" 
                                    value={customHeight}
                                    onChange={e => setCustomHeight(parseInt(e.target.value) || 100)}
                                    className="w-1/2 p-2 bg-transparent text-center font-bold text-gray-700 focus:outline-none" 
                                />
                            </div>
                            <button 
                                onClick={() => startNewCanvas(customWidth, customHeight)}
                                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3.5 rounded-xl font-bold shadow-lg transition-colors whitespace-nowrap"
                            >البدء</button>
                        </div>
                    </div>
                </div>

                {/* ─── Drafts Section ─── */}
                {hasDraft && (
                    <div className="mt-10">
                        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>
                            أكمل تصميمك (المسودة)
                        </h3>
                        <div className="glass rounded-2xl p-4 inline-block w-full max-w-sm relative" style={{ backgroundImage: "repeating-linear-gradient(45deg, #eee 25%, transparent 25%, transparent 75%, #eee 75%, #eee), repeating-linear-gradient(45deg, #eee 25%, #fff 25%, #fff 75%, #eee 75%, #eee)", backgroundSize: "10px 10px" }}>
                            <img src={localStorage.getItem('hofu_draft') || ''} alt="Draft" className="w-full h-40 object-contain rounded-xl border border-gray-200 mb-3 bg-transparent" />
                            <div className="flex gap-2">
                                <button onClick={loadDraft} className="flex-1 bg-gray-900 hover:bg-black text-white py-2.5 rounded-lg font-bold text-sm transition-colors shadow-md">فتح المسودة</button>
                                <button onClick={deleteDraft} className="px-4 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg font-bold transition-colors" title="حذف">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ─── Footer ─── */}
                <footer className="mt-12 mb-8 text-center text-gray-500 font-bold text-sm opacity-80">
                    تصميم وتطوير أنس دحبور © 2026 - HoFu Systems
                </footer>
            </div>
        </section>
    );
}
