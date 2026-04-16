// src/components/TopNavigation.jsx
// Complete navigation bar with User Guide button

import React from 'react';
import { useEditor } from '../context/EditorContext';
import { mergeToCanvas } from '../utils/exportService';

export default function TopNavigation() {
    const { 
        imageObj, 
        isBlankCanvas,
        historyIndex, 
        historyArray, 
        overlays,
        showLoading,
        hideLoading,
        showMessage,
        canvasRef,
        filterVals,
        setShowExportModal,
        setShowExitModal,
        setShowGuideModal,
        performUndo,
        performRedo
    } = useEditor();

    const isEditorActive = imageObj || isBlankCanvas;

    const handleHome = () => setShowExitModal(true);

    const handleSaveDraft = async () => {
        showLoading("جاري الحفظ...");
        try {
            const canvas = canvasRef.current;
            if (!canvas) throw new Error("Canvas not ready");
            const finalCanvas = await mergeToCanvas(canvas, imageObj, filterVals, overlays, 1, false);
            localStorage.setItem('hofu_draft', finalCanvas.toDataURL('image/webp', 0.8));
            showMessage('نجاح', 'تم حفظ المسودة في متصفحك', 'success');
        } catch (e) {
            console.error(e);
            showMessage('خطأ', 'فشل الحفظ', 'error');
        } finally {
            hideLoading();
        }
    };

    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < historyArray.length - 1;

    return (
        <nav className="glass sticky top-0 z-50 px-4 sm:px-6 py-2 flex justify-between items-center h-[70px]">
            {/* ─── Logo ─── */}
            <div className="flex items-center gap-3">
                <div className="bg-white p-1.5 rounded-lg shadow-sm border border-gray-100 flex items-center justify-center">
                    <img src="https://i.postimg.cc/hjh6C3T3/lwqw-hwfw.png" alt="HoFu Logo" className="h-7 object-contain" />
                </div>
                <span className="font-extrabold text-xl tracking-tight text-gray-900 hidden sm:block">
                    HoFu <span className="text-blue-600">Ai</span>
                </span>
            </div>
            
            {/* ─── Actions ─── */}
            <div className="flex items-center gap-2">
                {/* User Guide Button (always visible) */}
                <button 
                    onClick={() => setShowGuideModal(true)} 
                    className="glass-btn flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-indigo-600 text-sm border-indigo-200"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                    <span className="hidden sm:inline">دليل المستخدم</span>
                </button>

                {/* Editor-only actions */}
                {isEditorActive && (
                    <div className="flex items-center gap-2 sm:gap-3">
                        {/* Undo/Redo */}
                        <div className="flex bg-white/60 rounded-xl border border-white p-1 shadow-sm mr-2">
                            <button 
                                onClick={performUndo} disabled={!canUndo}
                                className="glass-btn p-2 rounded-lg text-gray-700" title="تراجع (Ctrl+Z)"
                                style={{ opacity: canUndo ? 1 : 0.4 }}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"></path></svg>
                            </button>
                            <button 
                                onClick={performRedo} disabled={!canRedo}
                                className="glass-btn p-2 rounded-lg text-gray-700 ml-1" title="تقدم (Ctrl+Y)"
                                style={{ opacity: canRedo ? 1 : 0.4 }}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6"></path></svg>
                            </button>
                        </div>

                        <button onClick={handleHome} className="glass-btn flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-gray-700 text-sm">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
                            <span className="hidden sm:inline">الرئيسية</span>
                        </button>
                        <button onClick={handleSaveDraft} className="glass-btn flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-gray-700 text-sm">
                            <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>
                            <span className="hidden sm:inline">حفظ مسودة</span>
                        </button>
                        <button onClick={() => setShowExportModal(true)} className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-4 sm:px-6 py-2.5 rounded-xl font-bold shadow-[0_4px_15px_rgba(37,99,235,0.3)] transition-all active:scale-95 text-sm">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                            تصدير احترافي
                        </button>
                    </div>
                )}
            </div>
        </nav>
    );
}
