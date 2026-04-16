// src/components/Modals.jsx
// All modal components: Toast, Loading, Export, Exit, UserGuide

import React, { useState } from 'react';
import { useEditor } from '../context/EditorContext';
import { mergeToCanvas } from '../utils/exportService';

// ═══════════════════════════════════════════
//                   TOAST
// ═══════════════════════════════════════════
export function Toast() {
    const { toast } = useEditor();

    let color = toast.type === 'error' ? 'ef4444' : (toast.type === 'success' ? '10b981' : '3b82f6');
    let bgClass = toast.type === 'error' ? 'bg-red-50 text-red-600' : (toast.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600');

    return (
        <div 
            className={`fixed bottom-8 left-8 glass border-r-4 shadow-[0_10px_40px_rgba(0,0,0,0.15)] rounded-2xl p-4 flex items-center gap-3 max-w-sm pointer-events-none z-[300] transition-all duration-400 ${toast.show ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0'}`}
            style={{ borderRightColor: `#${color}` }}
        >
            <div className={`p-2 rounded-full ${bgClass}`}>
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
            </div>
            <div>
                <h4 className="font-extrabold text-gray-900 text-sm">{toast.title || 'رسالة'}</h4>
                <p className="text-xs text-gray-600 font-bold">{toast.message || '...'}</p>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════
//              LOADING OVERLAY
// ═══════════════════════════════════════════
export function LoadingOverlay() {
    const { loading } = useEditor();
    if (!loading.show) return null;

    return (
        <div className="fixed inset-0 bg-white/70 backdrop-blur-md flex flex-col items-center justify-center z-[150]">
            <div className="loader-spinner mb-4"></div>
            <p className="text-gray-900 font-extrabold text-xl mb-1">{loading.text || 'جاري المعالجة...'}</p>
            <p className="text-blue-600 text-sm font-bold animate-pulse">HoFu Ai يعمل الآن</p>
        </div>
    );
}

// ═══════════════════════════════════════════
//              EXPORT MODAL
// ═══════════════════════════════════════════
export function ExportModal() {
    const { imageObj, filterVals, overlays, showLoading, hideLoading, showMessage, canvasRef, showExportModal, setShowExportModal } = useEditor();
    const [scale, setScale] = useState("1");
    const [format, setFormat] = useState("image/png");

    const close = () => setShowExportModal(false);

    const executeExport = async (isTransparent) => {
        showLoading("تجهيز الملف بدقة احترافية عالية...");
        const finalFormat = isTransparent ? 'image/png' : format;
        
        try {
            const finalCanvas = await mergeToCanvas(canvasRef.current, imageObj, filterVals, overlays, parseInt(scale), isTransparent);
            const link = document.createElement('a'); 
            link.download = `HoFu_${isTransparent ? 'Transparent_' : 'Export_'}${Date.now()}.${finalFormat.split('/')[1]}`; 
            
            if(finalFormat === 'image/jpeg' || finalFormat === 'image/webp') {
                link.href = finalCanvas.toDataURL(finalFormat, 0.9);
            } else {
                link.href = finalCanvas.toDataURL(finalFormat);
            }

            document.body.appendChild(link); 
            link.click(); 
            document.body.removeChild(link);
            
            close();
            showMessage("تم التصدير", `تم حفظ الصورة بجودة ${scale}x بنجاح!`, "success");
        } catch(e) {
            console.error(e);
            showMessage("خطأ", "فشل التصدير", "error");
        } finally {
            hideLoading();
        }
    };

    if (!showExportModal) return null;

    return (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-[100]">
            <div className="glass rounded-3xl w-full max-w-lg p-8 transform transition-all scale-100 opacity-100">
                <h3 className="text-2xl font-extrabold text-gray-900 mb-6 flex items-center gap-3">
                    <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg></div>
                    تصدير وإخراج الصورة (Export)
                </h3>
                
                <div className="mb-5">
                    <label className="block text-sm font-bold text-gray-700 mb-2">جودة التكبير (Resolution Scale)</label>
                    <select value={scale} onChange={e => setScale(e.target.value)} className="w-full p-4 border border-gray-200 rounded-xl outline-none focus:border-indigo-500 bg-white shadow-sm font-bold text-gray-700">
                        <option value="1">حجم طبيعي (1x)</option>
                        <option value="2">دقة عالية للطباعة (2x)</option>
                        <option value="5">دقة قصوى احترافية 4K/8K (5x)</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-2">التكبير (5x) يضمن لك دقة فيكتور عالية جداً للنصوص والملصقات.</p>
                </div>

                <div className="mb-8">
                    <label className="block text-sm font-bold text-gray-700 mb-2">صيغة الملف الأساسية</label>
                    <select value={format} onChange={e => setFormat(e.target.value)} className="w-full p-4 border border-gray-200 rounded-xl outline-none focus:border-indigo-500 bg-white shadow-sm font-bold text-gray-700">
                        <option value="image/png">PNG (الأفضل جودة)</option>
                        <option value="image/jpeg">JPG (حجم أقل للمشاركة)</option>
                    </select>
                </div>

                <div className="flex flex-col gap-3">
                    <button onClick={() => executeExport(false)} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold shadow-lg transition-transform active:scale-95 text-lg">
                        حفظ الصورة كاملة
                    </button>
                    <button onClick={() => executeExport(true)} className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white py-4 rounded-xl font-bold shadow-lg transition-transform active:scale-95 text-lg flex justify-center items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path></svg>
                        حفظ كشعار بدون خلفية (شفاف PNG)
                    </button>
                    <button onClick={close} className="mt-2 px-6 bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 py-3 rounded-xl font-bold transition-colors">إلغاء</button>
                </div>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════
//               EXIT MODAL
// ═══════════════════════════════════════════
export function ExitModal() {
    const { 
        imageObj, filterVals, overlays,
        showLoading, hideLoading, showMessage, 
        canvasRef, showExitModal, setShowExitModal, resetEditor
    } = useEditor();

    const close = () => setShowExitModal(false);

    const goHome = () => {
        resetEditor();
        close();
    };

    const handleExitSave = async () => {
        showLoading("جاري الحفظ...");
        try {
            const finalCanvas = await mergeToCanvas(canvasRef.current, imageObj, filterVals, overlays, 1, false);
            localStorage.setItem('hofu_draft', finalCanvas.toDataURL('image/webp', 0.8));
            showMessage('نجاح', 'تم حفظ المسودة في متصفحك', 'success');
            goHome();
        } catch (e) {
            console.error(e);
            showMessage('خطأ', 'فشل الحفظ', 'error');
        } finally {
            hideLoading();
        }
    };

    if (!showExitModal) return null;

    return (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-md flex items-center justify-center z-[200]">
            <div className="bg-white rounded-3xl w-full max-w-sm p-8 text-center shadow-2xl border border-gray-100 relative">
                <button onClick={close} className="absolute top-4 right-4 text-gray-400 hover:text-gray-700">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                </div>
                <h3 className="text-xl font-extrabold text-gray-900 mb-2">هل أنت متأكد من الخروج؟</h3>
                <p className="text-gray-500 text-sm font-semibold mb-8">عملك الحالي غير محفوظ، ماذا تريد أن تفعل؟</p>
                <div className="flex flex-col gap-3">
                    <button onClick={handleExitSave} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold shadow-md transition-colors">
                        حفظ بالمسودة والخروج
                    </button>
                    <button onClick={goHome} className="w-full bg-red-100 hover:bg-red-200 text-red-600 py-3 rounded-xl font-bold transition-colors">
                        خروج فوراً (بدون حفظ)
                    </button>
                </div>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════
//           USER GUIDE MODAL
// ═══════════════════════════════════════════
export function UserGuideModal() {
    const { showGuideModal, setShowGuideModal } = useEditor();
    
    if (!showGuideModal) return null;

    const close = () => setShowGuideModal(false);

    return (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-[200]">
            <div className="glass rounded-3xl w-full max-w-2xl p-8 max-h-[80vh] overflow-y-auto relative">
                <button onClick={close} className="absolute top-6 right-6 text-gray-500 hover:text-gray-900">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
                <h3 className="text-2xl font-extrabold text-indigo-700 mb-6 border-b border-gray-200 pb-3">دليل الاستخدام والاحتراف (HoFu Ai)</h3>
                
                <div className="space-y-6 text-gray-700 text-sm">
                    <div>
                        <h4 className="font-bold text-lg text-blue-600 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                            اختصارات لوحة المفاتيح (Shortcuts)
                        </h4>
                        <ul className="list-disc list-inside pr-4 mt-2 space-y-1">
                            <li><b>Delete / Backspace:</b> لحذف أي نص أو ملصق أو شكل محدد.</li>
                            <li><b>Ctrl + Z:</b> للتراجع عن أي خطوة (Undo).</li>
                            <li><b>Ctrl + Y:</b> للتقدم وإلغاء التراجع (Redo).</li>
                            <li><b>عجلة الماوس + Ctrl:</b> لتكبير وتصغير مساحة العمل بسرعة.</li>
                            <li><b>Alt + السحب:</b> لتحريك مساحة العمل (Pan).</li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-bold text-lg text-blue-600 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"></path></svg>
                            التعامل مع النصوص (Canva Style)
                        </h4>
                        <p className="mt-1">لتحريك النص، قم بسحبه من <b>الأيقونة العلوية ✥</b> أو من الأطراف لتجنب الدخول في وضع الكتابة. يمكنك إضافة الظلال، التحكم بالخطوط، و<b>تدوير العناصر</b> بحرية من أيقونة الدوران.</p>
                    </div>
                    <div>
                        <h4 className="font-bold text-lg text-blue-600 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                            مسح الخلفية للملصقات
                        </h4>
                        <p className="mt-1">إذا أضفت لوجو بخلفية بيضاء، حدده، وستجد زر "إزالة خلفية الملصق" في الأسفل، سيجعله لك شفافاً باحترافية.</p>
                    </div>
                    <div>
                        <h4 className="font-bold text-lg text-blue-600 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path></svg>
                            الفلاتر المتقدمة
                        </h4>
                        <p className="mt-1">يمكنك تعديل 6 فلاتر مختلفة: الإضاءة، التباين، التشبع، تغيير اللون (Hue)، التمويه (Blur)، والتعتيق (Sepia). استخدمها لتحويل صورتك لعمل فني احترافي.</p>
                    </div>
                    <div>
                        <h4 className="font-bold text-lg text-blue-600 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                            التدوير والتحويل
                        </h4>
                        <p className="mt-1">كل عنصر (نص، صورة، شكل) يمكن تدويره بحرية من أيقونة الدوران أعلى العنصر. يتم تصدير التدوير بدقة كاملة مع الأبعاد الاحترافية.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
