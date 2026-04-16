// src/components/WorkspaceCanvas.jsx
// Professional workspace: CSS filters on wrapper (not canvas data), zoom, pan, and erase drawing
// CRITICAL: Filters are applied via CSS on the wrapper element, NOT baked into canvas pixel data.
// This ensures the AI erase tool sees clean image data without filter artifacts.

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useEditor } from '../context/EditorContext';
import OverlayManager from './OverlayManager';

export default function WorkspaceCanvas() {
    const { 
        imageObj, 
        isBlankCanvas, 
        currentMode, 
        zoomLevel, 
        setZoomLevel,
        canvasRef,
        paths,
        setPaths,
        filterVals,
        brushSize,
        saveHistory,
        deselectOverlays
    } = useEditor();

    const containerRef = useRef(null);
    const wrapperRef = useRef(null);
    
    // Zoom/Pan State
    const [panInfo, setPanInfo] = useState({ isPanning: false, startX: 0, startY: 0, dx: 0, dy: 0, active: false });
    
    // Drawing State
    const drawInfo = useRef({ isDrawing: false, lastPoint: null });

    // ─── Initialize Canvas ───
    useEffect(() => {
        if (!imageObj && !isBlankCanvas) return;
        
        const canvas = canvasRef.current;
        if (!canvas) return;

        if (isBlankCanvas) {
            // For blank canvas, use the width/height stored on the imageObj
            canvas.width = imageObj?.width || 1080;
            canvas.height = imageObj?.height || 1080;
        } else {
            canvas.width = imageObj.naturalWidth || imageObj.width;
            canvas.height = imageObj.naturalHeight || imageObj.height;
        }

        renderCanvas();
        fitToContainer();
        
        window.addEventListener('resize', fitToContainer);
        return () => window.removeEventListener('resize', fitToContainer);
    }, [imageObj, isBlankCanvas]);

    // Re-render when paths change (erase mode)
    useEffect(() => {
        if (imageObj || isBlankCanvas) renderCanvas();
    }, [paths]);

    // ─── Apply CSS filter on wrapper (NOT on canvas data) ───
    // This keeps the canvas data clean for AI processing
    useEffect(() => {
        if (!wrapperRef.current) return;
        wrapperRef.current.style.filter = `brightness(${filterVals.brightness}%) contrast(${filterVals.contrast}%) saturate(${filterVals.saturate}%) hue-rotate(${filterVals.hue}deg) blur(${filterVals.blur}px) sepia(${filterVals.sepia}%)`;
    }, [filterVals]);

    // ─── Fit to container ───
    const fitToContainer = useCallback(() => {
        if (!containerRef.current || !canvasRef.current) return;
        const containerW = containerRef.current.clientWidth - 80;
        const containerH = containerRef.current.clientHeight - 80;
        const scaleX = containerW / canvasRef.current.width;
        const scaleY = containerH / canvasRef.current.height;
        let scale = Math.min(scaleX, scaleY);
        if (scale > 1) scale = 1;
        setZoomLevel(Math.max(0.1, Math.round(scale * 100) / 100));
        setPanInfo({ isPanning: false, startX: 0, startY: 0, dx: 0, dy: 0, active: false });
    }, []);

    // ─── Render Canvas (clean image + erase paths only, NO filter baking) ───
    const renderCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw base image WITHOUT filters (filters are CSS on wrapper)
        if (!isBlankCanvas && imageObj && imageObj.complete !== false) {
            ctx.drawImage(imageObj, 0, 0, canvas.width, canvas.height);
        } else {
            // Blank canvas = white background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        // Draw erase highlight paths (Magenta) for AI to detect
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 0, 200, 0.8)';
        
        paths.forEach(p => {
            if (!p.points || p.points.length < 2) return;
            ctx.lineWidth = p.width;
            ctx.beginPath();
            ctx.moveTo(p.points[0].x, p.points[0].y);
            for (let i = 1; i < p.points.length; i++) {
                ctx.lineTo(p.points[i].x, p.points[i].y);
            }
            ctx.stroke();
        });
    }, [imageObj, isBlankCanvas, paths]);

    // ─── Get pointer position relative to canvas ───
    const getPointerPos = useCallback((e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const scaleX = canvasRef.current.width / rect.width;
        const scaleY = canvasRef.current.height / rect.height;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }, []);

    // ─── Pointer Events ───
    const handlePointerDown = useCallback((e) => {
        // Pan mode: Alt key or pan toggle
        if (panInfo.active || e.altKey) {
            setPanInfo(p => ({ ...p, isPanning: true, startX: e.clientX - p.dx, startY: e.clientY - p.dy }));
            return;
        }

        // Not erase mode → let overlay handles work, deselect on background click
        if (currentMode !== 'erase') {
            if (!e.target.closest('.overlay-item') && !e.target.closest('.item-controls')) {
                deselectOverlays();
            }
            return;
        }

        // Erase mode → start drawing
        drawInfo.current.isDrawing = true;
        const pos = getPointerPos(e);
        drawInfo.current.lastPoint = pos;
        setPaths(prev => [...prev, { width: brushSize, points: [pos] }]);
    }, [panInfo.active, currentMode, brushSize, getPointerPos, deselectOverlays]);

    const handlePointerMove = useCallback((e) => {
        // Pan
        if (panInfo.isPanning) {
            setPanInfo(p => ({ ...p, dx: e.clientX - p.startX, dy: e.clientY - p.startY }));
            return;
        }

        // Erase drawing
        if (currentMode === 'erase' && drawInfo.current.isDrawing) {
            const pos = getPointerPos(e);
            setPaths(prev => {
                const currentPaths = [...prev];
                const activePath = currentPaths[currentPaths.length - 1];
                if (activePath) {
                    activePath.points = [...activePath.points, pos];
                }
                return currentPaths;
            });
            drawInfo.current.lastPoint = pos;
        }
    }, [panInfo.isPanning, currentMode, getPointerPos]);

    const handlePointerUp = useCallback(() => {
        if (panInfo.isPanning) {
            setPanInfo(p => ({ ...p, isPanning: false }));
        }

        if (currentMode === 'erase' && drawInfo.current.isDrawing) {
            drawInfo.current.isDrawing = false;
            drawInfo.current.lastPoint = null;
            saveHistory();
        }
    }, [panInfo.isPanning, currentMode, saveHistory]);

    // ─── Wheel Zoom ───
    useEffect(() => {
        const cContainer = containerRef.current;
        if (!cContainer) return;

        const handleWheel = (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey || panInfo.active) {
                e.preventDefault();
                const zoomDelta = e.deltaY > 0 ? -0.1 : 0.1;
                setZoomLevel(z => Math.max(0.1, Math.min(5, Math.round((z + zoomDelta) * 100) / 100)));
            }
        };

        cContainer.addEventListener('wheel', handleWheel, { passive: false });
        return () => cContainer.removeEventListener('wheel', handleWheel);
    }, [panInfo.active]);

    // ─── Alt Key for Pan Toggle ───
    useEffect(() => {
        const togglePan = (e) => {
            if (e.key === 'Alt') setPanInfo(p => ({ ...p, active: e.type === 'keydown' }));
        };
        window.addEventListener('keydown', togglePan);
        window.addEventListener('keyup', togglePan);
        return () => {
            window.removeEventListener('keydown', togglePan);
            window.removeEventListener('keyup', togglePan);
        };
    }, []);

    // ─── Touch Events for Mobile ───
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const touchStart = (e) => {
            if (currentMode === 'erase') {
                e.preventDefault();
                drawInfo.current.isDrawing = true;
                const pos = getPointerPos(e);
                drawInfo.current.lastPoint = pos;
                setPaths(prev => [...prev, { width: brushSize, points: [pos] }]);
            }
        };

        const touchMove = (e) => {
            if (currentMode === 'erase' && drawInfo.current.isDrawing) {
                e.preventDefault();
                const pos = getPointerPos(e);
                setPaths(prev => {
                    const currentPaths = [...prev];
                    const activePath = currentPaths[currentPaths.length - 1];
                    if (activePath) activePath.points = [...activePath.points, pos];
                    return currentPaths;
                });
            }
        };

        const touchEnd = () => {
            if (drawInfo.current.isDrawing) {
                drawInfo.current.isDrawing = false;
                saveHistory();
            }
        };

        canvas.addEventListener('touchstart', touchStart, { passive: false });
        canvas.addEventListener('touchmove', touchMove, { passive: false });
        window.addEventListener('touchend', touchEnd);

        return () => {
            canvas.removeEventListener('touchstart', touchStart);
            canvas.removeEventListener('touchmove', touchMove);
            window.removeEventListener('touchend', touchEnd);
        };
    }, [currentMode, brushSize, getPointerPos, saveHistory]);

    const isEditorActive = imageObj || isBlankCanvas;
    if (!isEditorActive) return null;

    return (
        <section className={`workspace-outer ${currentMode !== 'erase' ? 'interact-mode' : 'erase-mode'} ${panInfo.active ? 'cursor-grab' : (currentMode === 'erase' ? 'cursor-crosshair' : 'cursor-default')}`}>
            <div 
                ref={containerRef}
                className="workspace-inner"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
            >
                <div 
                    id="zoom-container"
                    style={{
                        width: canvasRef.current ? `${canvasRef.current.width * zoomLevel}px` : 'auto',
                        height: canvasRef.current ? `${canvasRef.current.height * zoomLevel}px` : 'auto',
                    }}
                >
                    <div 
                        id="canvas-wrapper" 
                        ref={wrapperRef} 
                        style={{ 
                            width: canvasRef.current ? `${canvasRef.current.width}px` : '100%',
                            height: canvasRef.current ? `${canvasRef.current.height}px` : '100%',
                            transform: `scale(${zoomLevel})`,
                            transformOrigin: 'top left'
                        }}
                    >
                        <canvas ref={canvasRef} id="editor-canvas"></canvas>
                        <OverlayManager />
                    </div>
                </div>
            </div>

            {/* ─── Floating Zoom Controls ─── */}
            <div className="zoom-controls glass">
                <button onClick={() => setZoomLevel(z => Math.max(0.1, z - 0.1))} className="p-1.5 hover:bg-white rounded-lg text-gray-700" title="تصغير">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7"></path></svg>
                </button>
                <span className="font-bold text-xs w-10 text-center text-gray-700">{Math.round(zoomLevel * 100)}%</span>
                <button onClick={() => setZoomLevel(z => Math.min(5, z + 0.1))} className="p-1.5 hover:bg-white rounded-lg text-gray-700" title="تكبير">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"></path></svg>
                </button>
            </div>
        </section>
    );
}
