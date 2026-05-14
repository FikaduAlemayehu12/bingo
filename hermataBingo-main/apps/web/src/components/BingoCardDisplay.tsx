//src/renderer/components/BingoCardDisplay.tsx
import React from 'react';

export interface BingoCardDisplayProps {
    cardIndex: number;
    cardGrid: number[][];
    calledNumbers: number[];
    winningPositions?: Array<[number, number]>;
    isWinner: boolean;
    pattern?: string;
}

const BingoCardDisplay: React.FC<BingoCardDisplayProps> = ({
    cardGrid,
    calledNumbers,
    winningPositions,
    isWinner,
}) => {
    const calledSet = new Set(calledNumbers.map(call => typeof call === 'number' ? call : call));

    const isNumberCalled = (_row: number, _col: number, value: number): boolean => {
        if (value === 0) return true; // FREE space
        return calledSet.has(value);
    };

    const isWinningPosition = (row: number, col: number): boolean => {
        if (!winningPositions) return false;
        return winningPositions.some(([r, c]) => r === row && c === col);
    };

    return (
        <div className="relative flex flex-col w-full h-full bg-white rounded-xl shadow-xl overflow-hidden border-4 border-blue-600">
            <div className="p-2 flex-1 flex flex-col min-h-0">
                {/* Card Numbers Grid */}
                <div className="grid grid-cols-5 grid-rows-5 gap-1 flex-1 min-h-0">
                    {cardGrid.map((row, rowIdx) =>
                        row.map((value, colIdx) => {
                            const isCalled = isNumberCalled(rowIdx, colIdx, value);
                            const isWinning = isWinningPosition(rowIdx, colIdx);
                            const isFree = value === 0;

                            return (
                                <div
                                    key={`${rowIdx}-${colIdx}`}
                                    className={`
                                        w-full h-full flex items-center justify-center font-black rounded-lg border-2 shadow-md leading-none
                                        text-2xl md:text-5xl lg:text-6xl xl:text-7xl
                                        ${isFree
                                            ? 'bg-yellow-400 border-black text-black'
                                            : isWinning
                                                ? 'bg-yellow-400 border-black text-black animate-pulse ring-8 ring-yellow-300 z-10 shadow-[0_0_30px_rgba(253,224,71,1)]'
                                                : isCalled
                                                    ? 'bg-blue-800 border-black text-white'
                                                    : 'bg-white border-black text-black'
                                        }
                                    `}
                                >
                                    {isFree ? '★' : value}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* OVERLAY: Blocked Icon (Only shows if NOT a winner and pattern checking is done) */}
            {!isWinner && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-transparent pointer-events-none">
                    <div className="transform -rotate-12 bg-white/60 p-6 rounded-full border-8 border-red-600/80 shadow-2xl flex flex-col items-center backdrop-blur-[2px]">
                        <svg className="w-24 h-24 md:w-32 md:h-32 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="10" strokeWidth="3"></circle>
                            <line x1="5" y1="5" x2="19" y2="19" strokeWidth="3"></line>
                        </svg>
                        <span className="text-red-700 font-black text-3xl md:text-4xl mt-2">ታግዷል</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BingoCardDisplay;