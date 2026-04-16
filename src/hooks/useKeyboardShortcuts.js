// src/hooks/useKeyboardShortcuts.js
// Centralized keyboard shortcuts hook

import { useEffect } from 'react';
import { useEditor } from '../context/EditorContext';

/**
 * Global keyboard shortcuts handler.
 * - Ctrl+Z: Undo
 * - Ctrl+Y / Ctrl+Shift+Z: Redo
 * - Delete/Backspace: Delete active overlay
 */
export default function useKeyboardShortcuts() {
    const { 
        performUndo, 
        performRedo, 
        activeOverlayId, 
        deleteOverlay 
    } = useEditor();

    useEffect(() => {
        const handleKeyDown = (e) => {
            // Don't intercept when typing in inputs/textareas
            if (
                e.target.tagName === 'INPUT' || 
                e.target.tagName === 'TEXTAREA' || 
                e.target.isContentEditable
            ) return;

            // Delete/Backspace → Remove active overlay
            if ((e.key === 'Delete' || e.key === 'Backspace') && activeOverlayId) {
                e.preventDefault();
                deleteOverlay(activeOverlayId);
            }

            // Ctrl/Cmd + Z → Undo
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                performUndo();
            }

            // Ctrl/Cmd + Y  OR  Ctrl/Cmd + Shift + Z → Redo
            if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
                e.preventDefault();
                performRedo();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [performUndo, performRedo, activeOverlayId, deleteOverlay]);
}
