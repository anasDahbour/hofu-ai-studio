// src/components/OverlayManager.jsx
// Complete overlay system with drag, resize, rotate, move handle, and z-index controls

import React, { useEffect, useRef, useCallback } from 'react';
import { useEditor } from '../context/EditorContext';

export default function OverlayManager() {
    const { 
        overlays, activeOverlayId, setActiveOverlayId, 
        updateOverlay, deleteOverlay, bringForward, sendBackward,
        currentMode, zoomLevel, saveHistory
    } = useEditor();
    
    const containerRef = useRef(null);

    // Active interaction state
    const dragInfo = useRef({ 
        isDragging: false, isResizing: false, isRotating: false,
        id: null, handle: null, moved: false,
        startX: 0, startY: 0, startLeft: 0, startTop: 0, startW: 0, startH: 0,
        centerX: 0, centerY: 0, startAngle: 0, initRotation: 0,
        startFontSize: 0
    });

    useEffect(() => {
        const handlePointerMove = (e) => {
            const info = dragInfo.current;
            if (!info.isDragging && !info.isResizing && !info.isRotating) return;
            
            info.moved = true;
            const clientX = e.clientX;
            const clientY = e.clientY;

            if (info.isRotating) {
                const currentAngle = Math.atan2(clientY - info.centerY, clientX - info.centerX) * (180 / Math.PI);
                const newRotation = info.initRotation + (currentAngle - info.startAngle);
                updateOverlay(info.id, { rotation: newRotation });
            } else if (info.isDragging) {
                const dx = (clientX - info.startX) / zoomLevel;
                const dy = (clientY - info.startY) / zoomLevel;
                updateOverlay(info.id, { 
                    x: info.startLeft + dx, 
                    y: info.startTop + dy 
                });
            } else if (info.isResizing) {
                const dx = (clientX - info.startX) / zoomLevel;
                const dy = (clientY - info.startY) / zoomLevel;
                
                let newW = info.startW, newH = info.startH;
                let newX = info.startLeft, newY = info.startTop;
                
                if (info.handle.includes('r')) newW = Math.max(30, info.startW + dx);
                if (info.handle.includes('l')) { newW = Math.max(30, info.startW - dx); newX = info.startLeft + dx; }
                if (info.handle.includes('b')) newH = Math.max(30, info.startH + dy);
                if (info.handle.includes('t')) { newH = Math.max(30, info.startH - dy); newY = info.startTop + dy; }
                
                const updates = { w: newW, h: newH, x: newX, y: newY };
                
                // Scale font size proportionally for text overlays
                const ov = overlays.find(o => o.id === info.id);
                if (ov?.type === 'text' && info.startFontSize && newW > 30) {
                    const scale = newW / info.startW;
                    updates.fontSize = Math.round(info.startFontSize * scale);
                }
                
                updateOverlay(info.id, updates);
            }
        };

        const handlePointerUp = () => {
            const info = dragInfo.current;
            if ((info.isDragging || info.isResizing || info.isRotating) && info.moved) {
                saveHistory();
            }
            dragInfo.current = { 
                isDragging: false, isResizing: false, isRotating: false, 
                id: null, handle: null, moved: false 
            };
        };

        const handleKeyDown = (e) => {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (activeOverlayId && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA' && !e.target.isContentEditable) {
                    deleteOverlay(activeOverlayId);
                    saveHistory();
                }
            }
        };

        document.addEventListener('pointermove', handlePointerMove);
        document.addEventListener('pointerup', handlePointerUp);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointermove', handlePointerMove);
            document.removeEventListener('pointerup', handlePointerUp);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [activeOverlayId, zoomLevel, overlays]);

    // ─── Start Drag ───
    const startDrag = useCallback((e, overlay) => {
        if (currentMode === 'erase') return;
        if (e.target.classList.contains('resize-handle') || e.target.classList.contains('rotate-handle')) return;
        
        const isTextClick = e.target.isContentEditable;
        setActiveOverlayId(overlay.id);
        
        // If clicking on text content directly (not move handle), don't drag
        if (isTextClick && !e.target.classList.contains('move-handle')) return;
        
        dragInfo.current = {
            isDragging: true, isResizing: false, isRotating: false,
            id: overlay.id, moved: false,
            startX: e.clientX, startY: e.clientY,
            startLeft: overlay.x, startTop: overlay.y,
            startW: overlay.w || 100, startH: overlay.h || 100
        };
        e.stopPropagation();
    }, [currentMode]);

    // ─── Start Resize ───
    const startResize = useCallback((e, overlay, handle) => {
        e.stopPropagation();
        setActiveOverlayId(overlay.id);
        dragInfo.current = {
            isDragging: false, isResizing: true, isRotating: false,
            id: overlay.id, handle, moved: false,
            startX: e.clientX, startY: e.clientY,
            startLeft: overlay.x, startTop: overlay.y,
            startW: overlay.w || 100, startH: overlay.h || 100,
            startFontSize: overlay.fontSize || 32
        };
    }, []);

    // ─── Start Rotate ───
    const startRotate = useCallback((e, overlay) => {
        e.stopPropagation();
        setActiveOverlayId(overlay.id);
        
        const el = document.getElementById(overlay.id);
        if (!el) return;
        
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
        
        dragInfo.current = {
            isDragging: false, isResizing: false, isRotating: true,
            id: overlay.id, moved: false,
            centerX, centerY, startAngle,
            initRotation: overlay.rotation || 0
        };
    }, []);

    // ─── Text Edit Handler ───
    const handleTextEdit = useCallback((e, id) => {
        updateOverlay(id, { content: e.target.innerText });
        saveHistory();
    }, [saveHistory]);

    // ─── Get shape clip-path ───
    const getShapeStyle = (shapeType, bg) => {
        const base = { backgroundColor: bg || '#3b82f6', width: '100%', height: '100%' };
        switch (shapeType) {
            case 'circle': return { ...base, borderRadius: '50%' };
            case 'triangle': return { ...base, clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' };
            case 'star': return { ...base, clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)' };
            default: return base; // rect
        }
    };

    return (
        <div id="overlay-layer" ref={containerRef} onClick={(e) => {
            if (e.target === containerRef.current) setActiveOverlayId(null);
        }}>
            {overlays.map(ov => (
                <div 
                    key={ov.id}
                    id={ov.id}
                    className={`overlay-item ${activeOverlayId === ov.id ? 'active' : ''}`}
                    data-type={ov.type}
                    style={{
                        left: ov.x, top: ov.y, 
                        width: ov.w ? `${ov.w}px` : 'auto', 
                        height: ov.type === 'text' ? 'auto' : (ov.h ? `${ov.h}px` : 'auto'),
                        zIndex: ov.zIndex,
                        opacity: ov.opacity,
                        transform: `rotate(${ov.rotation || 0}deg)`
                    }}
                    onPointerDown={(e) => startDrag(e, ov)}
                >
                    {/* ─── Content Renderers ─── */}
                    {ov.type === 'text' && (
                        <div 
                            contentEditable={activeOverlayId === ov.id}
                            suppressContentEditableWarning
                            onBlur={(e) => handleTextEdit(e, ov.id)}
                            style={{ 
                                color: ov.color || '#000000', 
                                fontFamily: ov.fontFamily || 'Cairo', 
                                fontSize: `${ov.fontSize || 32}px`, 
                                textAlign: ov.textAlign || 'center',
                                fontWeight: ov.bold ? 'bold' : 'normal',
                                fontStyle: ov.italic ? 'italic' : 'normal',
                                outline: 'none',
                                minWidth: '50px',
                                width: '100%',
                                textShadow: ov.shadowEnabled 
                                    ? `${ov.shadowOffset || 4}px ${ov.shadowOffset || 4}px ${ov.shadowBlur || 10}px ${ov.shadowColor || '#000000'}` 
                                    : 'none'
                            }}
                        >
                            {ov.content}
                        </div>
                    )}
                    
                    {ov.type === 'image' && <img src={ov.src} alt="" />}
                    
                    {ov.type === 'shape' && (
                        <div style={getShapeStyle(ov.shapeType, ov.bg)}></div>
                    )}

                    {/* ─── Interactive Handles (only when active) ─── */}
                    {activeOverlayId === ov.id && (
                        <>
                            {/* Resize Handles */}
                            {ov.allowResize && (
                                <>
                                    <div className="resize-handle tl" onPointerDown={(e) => startResize(e, ov, 'tl')}></div>
                                    <div className="resize-handle tr" onPointerDown={(e) => startResize(e, ov, 'tr')}></div>
                                    <div className="resize-handle bl" onPointerDown={(e) => startResize(e, ov, 'bl')}></div>
                                    <div className="resize-handle br" onPointerDown={(e) => startResize(e, ov, 'br')}></div>
                                </>
                            )}
                            
                            {/* Rotation Handle */}
                            <div className="rotate-handle" onPointerDown={(e) => startRotate(e, ov)}>
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                            </div>

                            {/* Move Handle (Canva-style, for text elements) */}
                            {ov.type === 'text' && (
                                <div className="move-handle" onPointerDown={(e) => {
                                    e.stopPropagation();
                                    setActiveOverlayId(ov.id);
                                    dragInfo.current = {
                                        isDragging: true, isResizing: false, isRotating: false,
                                        id: ov.id, moved: false,
                                        startX: e.clientX, startY: e.clientY,
                                        startLeft: ov.x, startTop: ov.y,
                                        startW: ov.w || 100, startH: ov.h || 100
                                    };
                                }}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8h16M4 16h16"></path></svg>
                                </div>
                            )}

                            {/* Item Controls Toolbar */}
                            <div className="item-controls" onPointerDown={e => e.stopPropagation()}>
                                {/* Color picker for text */}
                                {ov.type === 'text' && (
                                    <input 
                                        type="color" 
                                        value={ov.color || '#000000'} 
                                        onChange={e => updateOverlay(ov.id, { color: e.target.value })} 
                                        className="w-6 h-6 p-0 border-0 cursor-pointer" 
                                    />
                                )}
                                {/* Color picker for shape */}
                                {ov.type === 'shape' && (
                                    <input 
                                        type="color" 
                                        value={ov.bg || '#3b82f6'} 
                                        onChange={e => updateOverlay(ov.id, { bg: e.target.value })} 
                                        className="w-6 h-6 p-0 border-0 cursor-pointer" 
                                    />
                                )}
                                {/* Opacity slider */}
                                <input 
                                    type="range" min="0" max="1" step="0.1" 
                                    value={ov.opacity || 1} 
                                    onChange={e => updateOverlay(ov.id, { opacity: parseFloat(e.target.value) })} 
                                    className="w-16" title="الشفافية"
                                />
                                {/* Bring Forward */}
                                <div className="control-btn" title="لأعلى" onClick={() => bringForward(ov.id)}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>
                                </div>
                                {/* Send Backward */}
                                <div className="control-btn" title="لأسفل" onClick={() => sendBackward(ov.id)}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path></svg>
                                </div>
                                <div className="h-4 w-px bg-gray-300 mx-1"></div>
                                {/* Delete */}
                                <button className="control-btn delete" onClick={() => { deleteOverlay(ov.id); saveHistory(); }} title="حذف الطبقة">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                </button>
                            </div>
                        </>
                    )}
                </div>
            ))}
        </div>
    );
}
