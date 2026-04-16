// src/components/SidebarTools.jsx
// Right sidebar with 7 tool tabs matching the original monolithic design

import React from 'react';
import { useEditor } from '../context/EditorContext';

const tabs = [
    { 
        id: 'erase', 
        label: <>مسح<br/>العيوب</>,
        icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>,
        color: ''
    },
    { 
        id: 'bg-remove', 
        label: <>إزالة<br/>الخلفية</>,
        icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path>,
        color: 'text-purple-600'
    },
    { 
        id: 'text', 
        label: <>إضافة<br/>نص</>,
        icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"></path>,
        color: ''
    },
    { 
        id: 'image', 
        label: <>ملصقات<br/>وطبقات</>,
        icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>,
        color: ''
    },
    { 
        id: 'ai-sticker', 
        label: <>توليد<br/>AI</>,
        icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>,
        color: 'text-orange-500'
    },
    { 
        id: 'shapes', 
        label: <>أشكال<br/>هندسية</>,
        icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"></path>,
        color: ''
    },
    { 
        id: 'filters', 
        label: <>تعديل<br/>الألوان</>,
        icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path>,
        color: ''
    }
];

export default function SidebarTools() {
    const { imageObj, isBlankCanvas, currentMode, setCurrentMode } = useEditor();

    const isEditorActive = imageObj || isBlankCanvas;
    if (!isEditorActive) return null;

    return (
        <aside className="sidebar glass">
            {tabs.map(tab => (
                <button 
                    key={tab.id}
                    className={`tool-tab ${currentMode === tab.id ? 'active' : ''} ${tab.color}`}
                    data-mode={tab.id}
                    onClick={() => setCurrentMode(tab.id)}
                >
                    <svg className="w-6 h-6 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">{tab.icon}</svg>
                    <span className="tool-label">{tab.label}</span>
                </button>
            ))}
        </aside>
    );
}
