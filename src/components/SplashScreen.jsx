import React, { useEffect, useState } from 'react';

export default function SplashScreen() {
    const [visible, setVisible] = useState(true);
    const [render, setRender] = useState(true);

    useEffect(() => {
        const t1 = setTimeout(() => {
            setVisible(false);
        }, 3000); // 3 seconds cinematic intro
        
        const t2 = setTimeout(() => {
            setRender(false);
        }, 3800); // Wait for transition

        return () => { clearTimeout(t1); clearTimeout(t2); };
    }, []);

    if (!render) return null;

    return (
        <div 
            id="splash-screen" 
            style={{ 
                opacity: visible ? 1 : 0, 
                transform: visible ? 'scale(1)' : 'scale(1.1)',
                pointerEvents: visible ? 'auto' : 'none'
            }}
        >
            <div className="ai-circuit"></div>
            <div className="ai-core-container">
                <div className="ai-ring"></div>
                <div className="ai-ring-inner"></div>
                <div className="splash-logo">
                    <img src="https://i.postimg.cc/hjh6C3T3/lwqw-hwfw.png" alt="HoFu Logo" className="h-16 object-contain relative z-10" />
                </div>
            </div>
            <h1 className="splash-text">HoFu Ai System</h1>
            
            <div className="splash-dev flex flex-col items-center">
                <span className="text-gray-400 text-sm mb-1 uppercase tracking-widest">Engineered & Developed By</span>
                <div className="glitch-wrapper">
                    <span className="glitch-text text-blue-400" data-text="Anas Dahbour">Anas Dahbour</span>
                </div>
            </div>
            
            <div className="mt-12 flex gap-2">
                <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-bounce"></div>
                <div className="w-2.5 h-2.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2.5 h-2.5 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
        </div>
    );
}
