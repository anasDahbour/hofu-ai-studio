// src/App.jsx
// Root component - orchestrates all components

import React from 'react';
import { useEditor } from './context/EditorContext';
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts';
import SplashScreen from './components/SplashScreen';
import TopNavigation from './components/TopNavigation';
import SidebarTools from './components/SidebarTools';
import ContextPanel from './components/ContextPanel';
import WorkspaceCanvas from './components/WorkspaceCanvas';
import Dashboard from './components/Dashboard';
import { Toast, LoadingOverlay, ExportModal, ExitModal, UserGuideModal } from './components/Modals';

export default function App() {
  const { imageObj, isBlankCanvas } = useEditor();
  
  // Register global keyboard shortcuts
  useKeyboardShortcuts();

  const isEditorActive = imageObj || isBlankCanvas;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden">
      <SplashScreen />
      <TopNavigation />
      
      <main className="flex-grow flex overflow-hidden">
        {!isEditorActive ? (
          <Dashboard />
        ) : (
          <>
            <SidebarTools />
            <WorkspaceCanvas />
            <ContextPanel />
          </>
        )}
      </main>

      {/* Global Modals & Notifications */}
      <Toast />
      <LoadingOverlay />
      <ExportModal />
      <ExitModal />
      <UserGuideModal />
    </div>
  );
}
