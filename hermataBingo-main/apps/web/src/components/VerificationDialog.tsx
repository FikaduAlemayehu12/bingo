// src/renderer/components/VerificationDialog.tsx
import React from 'react';
import BingoCardDisplay from './BingoCardDisplay';

interface VerificationDialogProps {
    cardIndex: number;
    cardGrid: number[][];
    calledNumbers: number[];
    winningPositions?: Array<[number, number]>;
    isWinner: boolean;
    pattern?: string;
    currentNumber: { letter: string; number: number } | null;
    inputValue: string;
    onInputChange: (value: string) => void;
    onVerifyNext: () => void;
    onClose: () => void;
    disabled?: boolean;
}

const VerificationDialog: React.FC<VerificationDialogProps> = ({
    cardIndex,
    cardGrid,
    calledNumbers,
    winningPositions,
    isWinner,
    pattern,
    currentNumber,
    inputValue,
    onInputChange,
    onVerifyNext,
    onClose,
    disabled = false,
}) => {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            {/* Main Frame: Responsive Width/Height - Expanded for larger card */}
            <div className="w-full max-w-[98vw] h-full max-h-[95vh] bg-slate-900 rounded-3xl shadow-2xl border-4 border-blue-500/50 flex flex-col md:flex-row overflow-hidden relative">

                {/* Background GIF for Winner - Only visible when isWinner is true */}
                {isWinner && (
                    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden rounded-3xl">
                        <img
                            src="/assets/images/win1.gif"
                            alt="Winner Background"
                            className="w-full h-full object-cover opacity-60 blur-sm"
                        />
                        <div className="absolute inset-0 bg-slate-900/40"></div> {/* Overlay to ensure text readability */}
                    </div>
                )}

                {/* Close 'X' Button (Top Right) */}
                <button
                    onClick={onClose}
                    className="absolute top-2 right-2 md:top-4 md:right-4 z-20 text-white/40 hover:text-white hover:bg-red-500/80 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-xl md:text-2xl font-bold transition-all"
                >
                    ×
                </button>

                {/* --- LEFT SIDE: CARD ONLY (75% Width) --- */}
                <div className="flex-1 md:w-3/4 flex flex-col items-center justify-center p-4 bg-black/20 border-b md:border-b-0 md:border-r border-white/5 min-h-0 z-10">

                    {/* Bingo Card (Flexible height with object-contain logic) */}
                    <div className="flex-1 w-full flex items-center justify-center min-h-0">
                        <div className="max-h-full max-w-full aspect-square flex items-center justify-center">
                            {cardGrid && cardGrid.length > 0 && cardGrid[0] && cardGrid[0].length > 0 ? (
                                <BingoCardDisplay
                                    cardIndex={cardIndex}
                                    cardGrid={cardGrid}
                                    calledNumbers={calledNumbers}
                                    winningPositions={winningPositions}
                                    isWinner={isWinner}
                                    pattern={pattern}
                                />
                            ) : (
                                /* Empty Grid State - Proper 5x5 Layout */
                                <div className="w-full h-full aspect-square bg-white rounded-xl shadow-2xl border-4 border-blue-600 overflow-hidden flex flex-col">

                                    {/* Card Body */}
                                    <div className="p-3 flex-1 flex flex-col min-h-0">

                                        {/* 5x5 Grid - All Rows */}
                                        <div className="grid grid-cols-5 grid-rows-5 gap-1 flex-1">
                                            {Array.from({ length: 25 }).map((_, i) => (
                                                <div
                                                    key={i}
                                                    className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border-2 border-gray-300 flex items-center justify-center text-gray-400 font-bold text-3xl shadow-inner hover:shadow-md transition-shadow"
                                                >
                                                    {i === 12 ? '⭐' : ''}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* --- RIGHT SIDE: STATUS + CONTROLS (25% Width) --- */}
                <div className="h-[35%] md:h-full md:w-1/4 flex flex-row md:flex-col items-center justify-between p-4 bg-gradient-to-br from-slate-900/80 to-blue-950/80 flex-shrink-0 gap-4 z-10 overflow-y-auto">

                    {/* Top Section: Status & Big Number */}
                    <div className="flex flex-col items-center w-full gap-4">
                        {/* Winning Pattern Name (Golden Appearance) */}
                        {isWinner && (
                            <div className="w-full bg-gradient-to-b from-yellow-300 via-yellow-500 to-yellow-600 p-2 md:p-3 rounded-xl shadow-[0_0_20px_rgba(234,179,8,0.3)] border-2 border-yellow-200/50 text-center animate-pulse">
                                <span className="text-black font-black text-base md:text-xl uppercase tracking-widest drop-shadow-sm">
                                    {pattern}
                                </span>
                            </div>
                        )}

                        {/* Big Current Number Display */}
                        {currentNumber ? (
                            <div className="flex flex-col items-center">
                                <div className="text-blue-300 font-bold tracking-[0.2em] mb-2 text-xs md:text-sm uppercase hidden md:block">
                                    መጨረሻ የተጠራው
                                </div>
                                <div className="w-24 h-24 md:w-40 md:h-40 bg-slate-800 rounded-2xl md:rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] border-2 md:border-4 border-white/10 flex flex-col items-center justify-center relative overflow-hidden group">
                                    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                    <span className={`text-5xl md:text-6xl font-black 
                                        ${currentNumber.letter === 'B' ? 'text-red-500' :
                                            currentNumber.letter === 'I' ? 'text-blue-500' :
                                                currentNumber.letter === 'N' ? 'text-green-500' :
                                                    currentNumber.letter === 'G' ? 'text-purple-500' : 'text-orange-500'
                                        }`}
                                        style={{ textShadow: '1px 1px 0px #fff' }}
                                    >
                                        {currentNumber.letter}
                                    </span>
                                    <span className="text-5xl md:text-7xl font-black text-white leading-none mt-[-2px] md:mt-[-5px]">
                                        {currentNumber.number}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div className="text-white/30 text-xl md:text-2xl font-bold">Ready</div>
                        )}
                    </div>

                    {/* Bottom Section: Controls */}
                    <div className="w-full flex flex-col gap-2 flex-shrink-0 mt-auto">
                        {/* Input Field */}
                        <div className="relative">
                            <input
                                type="text"
                                value={inputValue}
                                onChange={(e) => onInputChange(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && inputValue.trim() && onVerifyNext()}
                                placeholder="Next Card #"
                                autoFocus
                                disabled={disabled}
                                className={`w-full px-4 py-2 md:py-3 text-xl md:text-2xl font-bold text-center bg-white text-slate-900 rounded-xl border-4 border-blue-500/30 focus:border-yellow-400 focus:ring-4 focus:ring-yellow-400/20 outline-none transition-all placeholder:text-gray-300 shadow-lg ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                            />
                        </div>

                        {/* Buttons (Side by Side) */}
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                onClick={onVerifyNext}
                                disabled={disabled || !inputValue.trim()}
                                className={`py-2 md:py-3 text-white text-sm md:text-base font-bold rounded-lg shadow-lg flex items-center justify-center gap-2 border-b-4 transition-all
                                    ${(disabled || !inputValue.trim())
                                        ? 'bg-gray-500 border-gray-700 opacity-50 cursor-not-allowed pointer-events-none'
                                        : 'bg-green-600 hover:bg-green-500 border-green-800 hover:scale-[1.02] active:scale-95'}`}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                VERIFY
                            </button>
                            <button
                                onClick={onClose}
                                className="py-2 md:py-3 bg-red-600 hover:bg-red-500 text-white text-sm md:text-base font-bold rounded-lg shadow-lg hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 border-b-4 border-red-800"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                                CLOSE
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default VerificationDialog;