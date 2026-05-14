// src/renderer/components/VerifyErrorModal.tsx
import React, { useEffect } from 'react';

interface VerifyErrorModalProps {
    message: string;
    onDismiss: () => void;
}

const VerifyErrorModal: React.FC<VerifyErrorModalProps> = ({ message, onDismiss }) => {

    // Auto-dismiss after 4 seconds
    useEffect(() => {
        const timer = setTimeout(() => {
            onDismiss();
        }, 4000);
        return () => clearTimeout(timer);
    }, [onDismiss]);

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-slate-800 border-2 border-red-500 text-white p-6 rounded-2xl shadow-2xl text-center max-w-sm w-full transform animate-scaleIn">

                {/* Error Icon */}
                <div className="text-5xl mb-4">⚠️</div>

                {/* Title */}
                <h3 className="text-xl font-bold text-red-400 mb-2">Error</h3>

                {/* The Error Message (Amharic) */}
                <div className="text-lg font-black text-white mb-6 tracking-wide">
                    {message}
                </div>

                {/* OK Button */}
                <button
                    onClick={onDismiss}
                    className="w-full py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold shadow-lg transition-colors border-b-4 border-red-800 active:border-b-0 active:translate-y-1"
                >
                    OK
                </button>
            </div>
        </div>
    );
};

export default VerifyErrorModal;
