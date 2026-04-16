// src/context/EditorContext.jsx
// Central state management - Complete with all features from original monolithic file

import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import { generateId } from '../utils/helpers';

const EditorContext = createContext();

export const useEditor = () => useContext(EditorContext);

// Default filter values - includes ALL 6 filters from original
const DEFAULT_FILTERS = {
    brightness: 100,
    contrast: 100,
    saturate: 100,
    hue: 0,
    blur: 0,
    sepia: 0
};

export const EditorProvider = ({ children }) => {
    // ─── History State ───
    const [historyArray, setHistoryArray] = useState([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    
    // ─── Core Workflow ───
    const [imageObj, setImageObj] = useState(null);
    const [isBlankCanvas, setIsBlankCanvas] = useState(false);
    const [currentMode, setCurrentMode] = useState('erase');
    const [zoomLevel, setZoomLevel] = useState(1);
    
    // ─── Canvas & Edits ───
    const [paths, setPaths] = useState([]);
    const [filterVals, setFilterVals] = useState({ ...DEFAULT_FILTERS });
    const [brushSize, setBrushSize] = useState(40);
    
    // ─── Overlays (React state, not DOM) ───
    const [overlays, setOverlays] = useState([]);
    const [activeOverlayId, setActiveOverlayId] = useState(null);
    const [zIndexCounter, setZIndexCounter] = useState(10);
    
    // ─── UI States ───
    const [loading, setLoading] = useState({ show: false, text: '' });
    const [toast, setToast] = useState({ show: false, title: '', message: '', type: 'info' });
    
    // ─── Modal States ───
    const [showExportModal, setShowExportModal] = useState(false);
    const [showExitModal, setShowExitModal] = useState(false);
    const [showGuideModal, setShowGuideModal] = useState(false);

    // ─── Refs ───
    const canvasRef = useRef(null);
    
    // ─── Toast / Message System ───
    const showMessage = useCallback((title, message, type = 'info') => {
        setToast({ show: true, title, message, type });
        setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
    }, []);

    // ─── Loading Overlay ───
    const showLoading = useCallback((text) => setLoading({ show: true, text }), []);
    const hideLoading = useCallback(() => setLoading({ show: false, text: '' }), []);

    // ─── Update Base Image (replaces 'update-base-image' Custom Event) ───
    const updateBaseImage = useCallback((src) => {
        const img = new Image();
        img.onload = () => {
            setImageObj(img);
            setPaths([]); // Clear magenta paths after successful AI processing
        };
        img.src = src;
    }, []);

    // ─── Undo / Redo ───
    const performUndo = useCallback(() => {
        if (historyIndex <= 0) return;
        const newIndex = historyIndex - 1;
        const state = historyArray[newIndex];
        if (state) {
            setPaths(state.paths ? [...state.paths] : []);
            setFilterVals(state.filterVals ? { ...state.filterVals } : { ...DEFAULT_FILTERS });
            setHistoryIndex(newIndex);
        }
    }, [historyIndex, historyArray]);

    const performRedo = useCallback(() => {
        if (historyIndex >= historyArray.length - 1) return;
        const newIndex = historyIndex + 1;
        const state = historyArray[newIndex];
        if (state) {
            setPaths(state.paths ? [...state.paths] : []);
            setFilterVals(state.filterVals ? { ...state.filterVals } : { ...DEFAULT_FILTERS });
            setHistoryIndex(newIndex);
        }
    }, [historyIndex, historyArray]);

    // ─── Reset Editor (go home) ───
    const resetEditor = useCallback(() => {
        setImageObj(null);
        setIsBlankCanvas(false);
        setHistoryArray([]);
        setHistoryIndex(-1);
        setOverlays([]);
        setActiveOverlayId(null);
        setPaths([]);
        setFilterVals({ ...DEFAULT_FILTERS });
        setBrushSize(40);
        setCurrentMode('erase');
    }, []);

    // ─── Initialize Canvas with Image ───
    const initCanvas = useCallback((img, isBlank) => {
        setIsBlankCanvas(isBlank);
        setImageObj(img);
        setPaths([]);
        setOverlays([]);
        setActiveOverlayId(null);
        setFilterVals({ ...DEFAULT_FILTERS });
        setCurrentMode('erase');
        
        const initialState = { 
            paths: [], 
            filterVals: { ...DEFAULT_FILTERS }
        };
        setHistoryArray([initialState]);
        setHistoryIndex(0);
    }, []);

    // ─── Save History State ───
    const saveHistory = useCallback(() => {
        setHistoryArray(prev => {
            const newHist = prev.slice(0, historyIndex + 1);
            newHist.push({ 
                paths: JSON.parse(JSON.stringify(paths)), 
                filterVals: { ...filterVals } 
            });
            // Cap at 20 states to save memory
            if (newHist.length > 20) newHist.shift();
            return newHist;
        });
        setHistoryIndex(prev => prev + 1);
    }, [historyIndex, paths, filterVals]);

    // ─── Overlay Actions ───
    const addOverlay = useCallback((overlayProps) => {
        const id = generateId('ov');
        const newZ = zIndexCounter + 1;
        setZIndexCounter(newZ);
        
        const newOverlay = {
            id,
            zIndex: newZ,
            opacity: 1,
            rotation: 0, // Rotation support
            x: imageObj ? (imageObj.width / 2 - 100) : 100,
            y: imageObj ? (imageObj.height / 2 - 100) : 100,
            allowResize: true,
            // Text Shadow defaults
            shadowEnabled: false,
            shadowColor: '#000000',
            shadowBlur: 10,
            shadowOffset: 4,
            ...overlayProps
        };
        
        setOverlays(prev => [...prev, newOverlay]);
        setActiveOverlayId(id);
    }, [zIndexCounter, imageObj]);

    const updateOverlay = useCallback((id, updates) => {
        setOverlays(prev => prev.map(o => o.id === id ? { ...o, ...updates } : o));
    }, []);

    const deleteOverlay = useCallback((id) => {
        setOverlays(prev => prev.filter(o => o.id !== id));
        setActiveOverlayId(prev => prev === id ? null : prev);
    }, []);

    // ─── Deselect all overlays ───
    const deselectOverlays = useCallback(() => {
        setActiveOverlayId(null);
    }, []);

    // ─── Bring overlay forward/backward ───
    const bringForward = useCallback((id) => {
        const newZ = zIndexCounter + 1;
        setZIndexCounter(newZ);
        updateOverlay(id, { zIndex: newZ });
    }, [zIndexCounter, updateOverlay]);

    const sendBackward = useCallback((id) => {
        setOverlays(prev => prev.map(o => {
            if (o.id === id) {
                return { ...o, zIndex: Math.max(1, (o.zIndex || 1) - 1) };
            }
            return o;
        }));
    }, []);

    return (
        <EditorContext.Provider value={{
            // History
            historyArray, setHistoryArray, historyIndex, setHistoryIndex,
            // Core
            imageObj, setImageObj, isBlankCanvas, setIsBlankCanvas,
            currentMode, setCurrentMode, zoomLevel, setZoomLevel,
            // Canvas
            paths, setPaths, filterVals, setFilterVals,
            brushSize, setBrushSize,
            // Overlays
            overlays, setOverlays, activeOverlayId, setActiveOverlayId,
            zIndexCounter, setZIndexCounter,
            // UI
            loading, showLoading, hideLoading,
            toast, showMessage,
            // Modals
            showExportModal, setShowExportModal,
            showExitModal, setShowExitModal,
            showGuideModal, setShowGuideModal,
            // Refs
            canvasRef,
            // Actions
            addOverlay, updateOverlay, deleteOverlay, deselectOverlays,
            bringForward, sendBackward,
            updateBaseImage, performUndo, performRedo, 
            resetEditor, initCanvas, saveHistory
        }}>
            {children}
        </EditorContext.Provider>
    );
};
