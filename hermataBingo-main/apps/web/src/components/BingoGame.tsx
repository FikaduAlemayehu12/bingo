// src/renderer/components/BingoGame.tsx
import React, { useState, useEffect, useCallback, useRef } from "react";
import { CARTELA_DATA, convertToGrid } from "@bingo/shared";
import { patterns } from "@bingo/shared";
import { verifyCardWin } from "@bingo/shared";
import WinningPatternPage from "./WinningPatternPage";
import Settings from "./Settings";
import AuditPage from "./AuditPage";
import VerificationDialog from "./VerificationDialog";
import VerifyErrorModal from "./VerifyErrorModal";
import { AmharicAudioManager } from "../AmharicAudioManager";
import { 
    getActiveGame, 
    getLastGameConfig, 
    createGame, 
    startGame as apiStartGame,
    callNextNumber as apiCallNextNumber, 
    claimWin, 
    getUserStats,
    closeGame 
} from "../api";
import "../styles.css";

// Types

interface CalledNumber { number: number; letter: string; called_at: string; }
interface CurrentNumber { number: number; letter: string; }
interface GameState {
    id: string;
    pattern: string;
    selectedCards: number[];
    called_numbers: CalledNumber[];
    active: boolean;
    cardCost: number;
    hostPercentage: number;
}


interface BingoGameProps {
    currentUser: { id: string; username: string; email: string; role: string; isSuperAdmin: boolean } | null;
    onLogout: () => void;
    onBack: () => void;
    forceView?: "setup" | "game" | "patterns" | "settings" | "audit" | "setup-fresh" | null;
}

// AutoPlayCountdown Component
const AutoPlayCountdown: React.FC<{ seconds: number }> = React.memo(({ seconds }) => {
    // Semi-circle SVG parameters
    // Using radius 76 to fit well
    const radius = 76;
    const stroke = 12;
    const normalizedRadius = radius - stroke * 0.5;
    const circumference = normalizedRadius * Math.PI;

    // Animation Logic: Right to Left shrinking
    const progress = seconds / 5;
    const visibleLength = progress * circumference;

    // Color Interpolation - Vibrant Gold Theme
    let strokeColor = "#fbbf24"; // Amber-400
    if (seconds <= 2) strokeColor = "#dc2626"; // Red-600
    else if (seconds <= 3) strokeColor = "#f59e0b"; // Amber-500
    else if (seconds <= 4) strokeColor = "#ea580c"; // Orange-600

    return (
        // Added pt-4 to move it lower. Removed excessive scaling that causes clipping.
        <div className="flex flex-col items-center justify-center p-2 w-full h-full relative pt-6 transform scale-110">
            <div className="relative flex items-end justify-center mb-0 overflow-visible" style={{ width: radius * 2, height: radius + stroke * 0.5 }}>
                {/* Background Track */}
                <svg width={radius * 2} height={radius + stroke} viewBox={`0 0 ${radius * 2} ${radius + stroke}`} className="absolute bottom-0 drop-shadow-md overflow-visible">
                    <path
                        d={`M ${stroke / 2} ${radius} A ${normalizedRadius} ${normalizedRadius} 0 0 1 ${radius * 2 - stroke / 2} ${radius}`}
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth={stroke}
                        strokeLinecap="round"
                        fill="transparent"
                    />
                </svg>
                {/* Progress Bar */}
                <svg width={radius * 2} height={radius + stroke} viewBox={`0 0 ${radius * 2} ${radius + stroke}`} className="absolute bottom-0 drop-shadow-[0_0_15px_rgba(250,204,21,0.6)] overflow-visible">
                    <path
                        d={`M ${stroke / 2} ${radius} A ${normalizedRadius} ${normalizedRadius} 0 0 1 ${radius * 2 - stroke / 2} ${radius}`}
                        stroke={strokeColor}
                        strokeWidth={stroke}
                        strokeLinecap="round"
                        fill="transparent"
                        strokeDasharray={`${visibleLength} ${circumference}`}
                        style={{
                            transition: "stroke-dasharray 1s linear, stroke 0.5s ease",
                        }}
                    />
                </svg>
                <div className="absolute bottom-0 text-7xl font-black text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] z-10 leading-none"
                    style={{ textShadow: "0 0 20px rgba(0,0,0,0.5)" }}>
                    {seconds}
                </div>
            </div>
            <div className="text-white/60 font-bold text-xs tracking-[0.2em] uppercase mt-2">Next No.</div>
        </div>
    );
});

// FlyingNumber Component
const FlyingNumber: React.FC<{ number: number; letter: string }> = React.memo(({
    number,
    letter,
}) => (
    <div className="fixed top-20 left-10 z-50 pointer-events-none">
        <div
            className="flying-number text-[10rem] font-black text-red-500"
            style={{
                textShadow: '2px 2px 0px #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff'
            }}
        >
            {letter}-{number}
        </div>
    </div>
));

// ManualSelectionFlyingNumber Component
const ManualSelectionFlyingNumber: React.FC<{ number: number }> = React.memo(({
    number,
}) => (
    <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
        <div
            className="manual-flying-number text-8xl font-black text-yellow-400"
            style={{
                textShadow: '2px 2px 0px #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff, 0 0 20px rgba(250, 204, 21, 0.8)'
            }}
        >
            {number}
        </div>
    </div>
));

// NumberGrid Component
const NumberGrid: React.FC<{
    calledNumbers: CalledNumber[];
    currentNumber: CurrentNumber | null;
}> = React.memo(({ calledNumbers, currentNumber }) => {
    const calledSet = React.useMemo(
        () => new Set(calledNumbers.map((call) => call.number)),
        [calledNumbers]
    );

    const rows = React.useMemo(() => [
        { letter: "B", numbers: Array.from({ length: 15 }, (_, i) => i + 1), color: "bg-red-600" },
        { letter: "I", numbers: Array.from({ length: 15 }, (_, i) => i + 16), color: "bg-blue-600" },
        { letter: "N", numbers: Array.from({ length: 15 }, (_, i) => i + 31), color: "bg-green-600" },
        { letter: "G", numbers: Array.from({ length: 15 }, (_, i) => i + 46), color: "bg-purple-600" },
        { letter: "O", numbers: Array.from({ length: 15 }, (_, i) => i + 61), color: "bg-orange-600" },
    ], []);

    return (
        <div className="number-grid bg-[#050a1e] rounded-xl shadow-2xl p-3 border border-indigo-900/50 select-none overflow-x-auto relative overflow-hidden">
            {/* Glossy overlay effect */}
            <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

            <div className="min-w-max grid grid-cols-[auto_repeat(15,1fr)] gap-y-2 relative z-10">
                {rows.map((row) => (
                    <React.Fragment key={row.letter}>
                        {/* Letter Header */}
                        <div className={`w-12 h-12 flex items-center justify-center rounded-md font-black text-4xl text-white shadow-lg z-10 ${row.color} border border-white/20 mr-6`} style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}>
                            {row.letter}
                        </div>

                        {/* Numbers */}
                        {row.numbers.map((num) => {
                            const isCalled = calledSet.has(num);
                            const isCurrent = currentNumber?.number === num;
                            return (
                                <div
                                    key={num}
                                    className={`
                                        w-12 h-12 flex items-center justify-center text-4xl font-black transition-all duration-300 relative group
                                        ${isCurrent
                                            ? "text-yellow-400 scale-125 z-20"
                                            : isCalled
                                                ? "bg-gradient-to-br from-red-600 to-orange-500 text-white shadow-inner border border-red-400/50 rounded-md" // Red-Orange Gradient
                                                : "text-white/90"
                                        }
                                    `}
                                    style={{ fontFamily: '"Times New Roman", serif' }}
                                >
                                    {/* Background glow for current/called numbers */}
                                    {isCurrent && <div className="absolute inset-0 bg-yellow-500/20 blur-xl rounded-full animate-pulse" />}

                                    <span className={`relative z-10 ${isCurrent ? "drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" : ""}`}>
                                        {num}
                                    </span>
                                </div>
                            );
                        })}

                        {/* Row Separator Line (except last one) */}
                        {row.letter !== 'O' && (
                            <div className="col-span-full h-px bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent my-1" />
                        )}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
});

// BingoGame Component
const BingoGame: React.FC<BingoGameProps> = ({ currentUser, onLogout, onBack, forceView }) => {
    const [gameState, setGameState] = useState<GameState | null>(null);
    const [selectedCards, setSelectedCards] = useState<number[]>([]);
    const [selectedPattern, setSelectedPattern] = useState<string>("blackout");
    const [calledNumbers, setCalledNumbers] = useState<CalledNumber[]>([]);
    const [currentNumber, setCurrentNumber] = useState<CurrentNumber | null>(null);
    const [currentView, setCurrentView] = useState<"setup" | "game" | "patterns" | "settings" | "audit">("setup");
    const [checkingBingo, setCheckingBingo] = useState<boolean>(false);
    const [checkCardNumbers, setCheckCardNumbers] = useState<string[]>([""]);
    const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
    const [showFlyingNumber, setShowFlyingNumber] = useState<boolean>(false);
    const [flyingNumber, setFlyingNumber] = useState<CurrentNumber | null>(null);
    const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
    const [countdown, setCountdown] = useState<number>(5);
    const [autoPlayTimer, setAutoPlayTimer] = useState<NodeJS.Timeout | null>(null);
    const [countdownTimer, setCountdownTimer] = useState<NodeJS.Timeout | null>(null);
    const [winnerDisplay, setWinnerDisplay] = useState<{ cardIndex: number; pattern: string; index: number; } | null>(null);
    const winnerAudioRef = useRef<HTMLAudioElement | null>(null);
    const winnerGifRef = useRef<HTMLImageElement | null>(null);
    const isStartingRef = useRef<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [cardCost, setCardCost] = useState<number>(() => {
        const stored = localStorage.getItem("bingo_cardCost");
        return stored ? parseInt(stored, 10) : 20;
    });
    const [hostPercentage, setHostPercentage] = useState<number>(() => {
        const stored = localStorage.getItem("bingo_hostPercentage");
        return stored ? parseInt(stored, 10) : 33;
    });
    const [language, setLanguage] = useState<string>("en");
    const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
    const [verifiedCardData, setVerifiedCardData] = useState<{
        cardIndex: number;
        cardGrid: number[][];
        calledNumbers: number[];
        winningPositions?: Array<[number, number]>;
        isWinner: boolean;
        pattern?: string;
    } | null>(null);
    const [manualInput, setManualInput] = useState<string>("");
    const [gameWon, setGameWon] = useState<boolean>(false);
    const [verifiedWinners, setVerifiedWinners] = useState<number[]>([]);
    const [lockedCards, setLockedCards] = useState<number[]>([]);
    const [blockedCards, setBlockedCards] = useState<number[]>([]);
    const [verifyErrorMsg, setVerifyErrorMsg] = useState<string | null>(null);
    const [manualFlyingNumbers, setManualFlyingNumbers] = useState<Array<{ id: number; number: number }>>([]);
    const [isActionLoading, setIsActionLoading] = useState<boolean>(false);

    // Balance State
    const [balance, setBalance] = useState<number>(0);
    const [failedAttempts, setFailedAttempts] = useState<number>(0);

    const audioManagerRef = useRef<AmharicAudioManager | null>(null);

    // Helper to check balance - STRICT ENFORCEMENT
    const canSelectCards = (currentCount: number, cardsToAdd: number): boolean => {
        // Training Mode: 1 or 2 cards are free
        const futureTotalCards = currentCount + cardsToAdd;
        if (futureTotalCards <= 2) return true;

        const futureCost = (hostPercentage / 100) * futureTotalCards * cardCost;
        return balance > futureCost;
    };

    // Fetch Balance (only on mount and view changes, NOT on selectedCards change)
    useEffect(() => {
        if (currentUser) {
            const fetchBalance = async () => {
                try {
                    const stats = await getUserStats(currentUser.id);
                    if (stats?.balance !== undefined) setBalance(stats.balance);
                } catch (e) { }
            };
            fetchBalance();
            const interval = setInterval(fetchBalance, 10000);
            return () => clearInterval(interval);
        }
    }, [currentUser, currentView]);

    if (!audioManagerRef.current) {
        audioManagerRef.current = new AmharicAudioManager(language);
    }

    useEffect(() => {
        if (audioManagerRef.current) {
            audioManagerRef.current.setLanguage(language);
        }
    }, [language]);

    const audioManager = audioManagerRef.current!;
    const cards = Object.values(CARTELA_DATA).map(convertToGrid);


    useEffect(() => {
        if (forceView) {
            if (forceView === 'setup-fresh') {
                handleNewGame();
            } else {
                setCurrentView(forceView as any);
            }
        }
    }, [forceView]);

    useEffect(() => {
        checkActiveGame();
        document.body.className = isDarkMode ? "dark-mode" : "bright-mode";
        return () => {
            if (autoPlayTimer) clearInterval(autoPlayTimer);
            if (countdownTimer) clearInterval(countdownTimer);
            audioManager.stopAll();
        };
    }, [autoPlayTimer, countdownTimer, isDarkMode]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const titleBar = document.querySelector(".custom-titlebar");
            if (dropdownOpen && titleBar && !titleBar.contains(event.target as Node)) {
                setDropdownOpen(null);
            }
        };
        document.addEventListener("click", handleClickOutside);
        return () => document.removeEventListener("click", handleClickOutside);
    }, [dropdownOpen]);

    useEffect(() => {
        // Checking bingo effects
    }, [checkingBingo]);

    useEffect(() => {
        if (errorMessage) {
            const timer = setTimeout(() => setErrorMessage(null), 4000);
            return () => clearTimeout(timer);
        }
    }, [errorMessage]);

    const allNumbersCalled = calledNumbers.length === 75;

    const handleMenuClick = (item: string) => {
        if ((gameWon || allNumbersCalled) && (item === "configuration" || item === "audit" || item === "winningPattern" || item === "settings")) {
            return;
        }

        if (item === "configuration") {
            setDropdownOpen(dropdownOpen === item ? null : item);
        } else if (item === "audit") {
            setCurrentView("audit");
            setDropdownOpen(null);
        } else if (item === "winningPattern") {
            setCurrentView("patterns");
            setDropdownOpen(null);
        } else if (item === "settings") {
            setCurrentView("settings");
            setDropdownOpen(null);
        }
    };

    const [isReshuffling, setIsReshuffling] = useState<boolean>(false);

    const handleRefresh = async () => {
        stopAutoPlay();
        setIsReshuffling(true);

        try {
            // Use the centralized audio manager to prevent creating new Audio instances
            await audioManager.playReshuffle();
        } catch (e) {
            console.warn("Reshuffle audio failed:", e);
        }

        // Wait for animation/audio
        await new Promise(resolve => setTimeout(resolve, 5000));

        // Reset Game State (Soft Reset)
        setCalledNumbers([]);
        setCurrentNumber(null);
        setFlyingNumber(null);
        setErrorMessage(null);
        setWinnerDisplay(null);
        setVerifiedCardData(null);
        setCheckCardNumbers([""]);
        setCheckingBingo(false);
        setBlockedCards([]);
        setGameWon(false);
        setVerifiedWinners([]);

        // If backend needs reset, we might need an API call here, 
        // but often clearing client state is enough for "Reshuffle" visual if shuffling happens on call.
        
        setIsReshuffling(false);

        setIsReshuffling(false);
    };

    // NEW: Handle Repeat Last Game
    const handleRepeatLastGame = async () => {
        if (isActionLoading) return;
        setIsActionLoading(true);
        try {
            const config = await getLastGameConfig();
            if (config) {
                setSelectedCards(config.selectedCards || config.selected_cards || []);
                setSelectedPattern(config.pattern || 'blackout');
                if (config.cardCost) setCardCost(config.cardCost);
                if (config.hostPercentage) setHostPercentage(config.hostPercentage);
                setCalledNumbers([]);
                setCurrentNumber(null);
                setGameState(null);
                setGameWon(false);
                setVerifiedWinners([]);
                        setWinnerDisplay(null);
                setBlockedCards([]);
                setIsAutoPlaying(false);
                setCurrentView("setup");
            } else {
                setErrorMessage("No previous game found.");
            }
        } catch (e) {
            console.error(e);
            setErrorMessage("Error fetching last game config.");
        } finally {
            setIsActionLoading(false);
        }
    };

    const checkActiveGame = async (): Promise<void> => {
        if (forceView === 'setup-fresh') {
            handleNewGame();
            return;
        }
        try {
            const activeGame = await getActiveGame();
            if (activeGame) {
                const { config } = activeGame;
                setGameState({
                    id: activeGame.id,
                    pattern: config.pattern || 'blackout',
                    selectedCards: config.selectedCards || [],
                    called_numbers: [], 
                    active: true,
                    cardCost: config.cardCost || 20,
                    hostPercentage: config.hostPercentage || 33,
                });
                setCalledNumbers([]);
                setSelectedCards(config.selectedCards || []);
                setSelectedPattern(config.pattern || 'blackout');
                setCardCost(config.cardCost || 20);
                setHostPercentage(config.hostPercentage || 33);
                setCurrentView("game");
            }
        } catch (error) {
            console.error("Failed to check active game:", error);
        }
    };


    const startGame = async (): Promise<void> => {
        if (isActionLoading) return;
        
        const selectedPatterns = selectedPattern.split(',').map(p => p.trim());
        const hasValidPattern = selectedPatterns.some(p => patterns.some((pat) => pat.id === p));

        if (selectedCards.length < 2 || !hasValidPattern) {
            setErrorMessage("Please select at least 2 cards and one winning pattern before starting the game.");
            return;
        }

        // Check balance before attempting to create game
        const isTraining = selectedCards.length <= 2;
        const totalCost = isTraining ? 0 : (hostPercentage / 100) * selectedCards.length * cardCost;
        if (balance <= totalCost && !isTraining) {
            setErrorMessage("እባኮትን ተጨማሪ ፓኬጅ ይሙሉ !!");
            const newAttempts = failedAttempts + 1;
            setFailedAttempts(newAttempts);

            // Auto-logout after 3 failed attempts
            if (newAttempts >= 3) {
                setTimeout(() => {
                    onLogout();
                }, 2000); // Give user time to see the message
            }
            return;
        }

        setIsActionLoading(true);
        try {
            const game = await createGame({
                name: `Game ${new Date().toLocaleString()}`,
                pattern: selectedPattern,
                selectedCards,
                cardCost,
                hostPercentage,
            });

            // Start the game immediately after creation in this UI flow
            await apiStartGame(game.id);

            setFailedAttempts(0);
            setGameState({
                id: game.id,
                pattern: selectedPattern,
                selectedCards,
                called_numbers: [],
                active: true,
                cardCost,
                hostPercentage,
            });
            setCalledNumbers([]);
            setCurrentNumber(null);
            setCurrentView("game");
                setVerifiedWinners([]);
        } catch (error) {
            console.error(error);
            alert("Failed to start game. Please try again.");
        } finally {
            setIsActionLoading(false);
        }
    };

    const callNextNumber = useCallback(async (): Promise<void> => {
        if (!gameState) return;
        try {
            const result = await apiCallNextNumber(gameState.id);
            if (!result) { stopAutoPlay(); return; }
            const newCall: CalledNumber = {
                number: result.number,
                letter: result.letter,
                called_at: new Date().toISOString(),
            };
            try { await audioManager.playNumber(result.number, result.letter); } catch (_) {}
            setFlyingNumber({ number: result.number, letter: result.letter });
            setShowFlyingNumber(true);
            setTimeout(() => setShowFlyingNumber(false), 2000);
            setCurrentNumber({ number: result.number, letter: result.letter });
            setCalledNumbers((prev) => [...prev, newCall]);
            } catch (error) {
            console.error("Error calling next number:", error);
            if (isAutoPlaying) {
                setIsAutoPlaying(false);
                if (autoPlayTimer) clearInterval(autoPlayTimer);
                if (countdownTimer) clearInterval(countdownTimer);
                setCountdown(5);
                audioManager.stopAll();
            }
            alert("Failed to call next number. Please try again.");
        }
    }, [gameState, isAutoPlaying, autoPlayTimer, countdownTimer]);

    const startAutoPlay = useCallback(async () => {
        if (!gameState || isAutoPlaying || isStartingRef.current) return;
        isStartingRef.current = true;
        try {
            await audioManager.playStart();
        } catch (error) { }
        setIsAutoPlaying(true);
        setCountdown(5);
        const countdownTimer = setInterval(() => setCountdown((prev) => (prev <= 1 ? 5 : prev - 1)), 1000);
        const autoTimer = setInterval(async () => {
            try {
                await callNextNumber();
            } catch (error) { }
        }, 5000);
        setCountdownTimer(countdownTimer);
        setAutoPlayTimer(autoTimer);
        isStartingRef.current = false;
    }, [gameState, isAutoPlaying, callNextNumber]);

    const stopAutoPlay = useCallback(() => {
        if (autoPlayTimer) clearInterval(autoPlayTimer);
        if (countdownTimer) clearInterval(countdownTimer);
        setIsAutoPlaying(false);
        isStartingRef.current = false;
        setCountdown(5);
        audioManager.stopAll();
    }, [autoPlayTimer, countdownTimer]);

    const playWinAudioSequence = async () => {
        try {
            await audioManager.playWinner();
        } catch (error) { }
    };

    const handleVerifyError = (msg: string) => setVerifyErrorMsg(msg);
    const onDismissVerifyError = () => {
        setVerifyErrorMsg(null);
        setCheckCardNumbers([""]);
    };

    const verifyBingo = async (): Promise<void> => {
        if (isActionLoading) return;

        const inputVal = checkCardNumbers[0];
        if (!inputVal || inputVal.trim() === "") return;
        const cardIndexToVerify = parseInt(inputVal.trim(), 10);
        if (isNaN(cardIndexToVerify)) {
            handleVerifyError("Invalid Number");
            return;
        }
        const isBlocked = blockedCards.includes(cardIndexToVerify);
        const isLocked = lockedCards.includes(cardIndexToVerify);
        const isSelected = selectedCards.includes(cardIndexToVerify);
        if (isBlocked) {
            handleVerifyError("የታገደ ቁጥር !!");
            return;
        }
        if (isLocked) {
            handleVerifyError("የተቆለፈ ቁጥር !!");
            return;
        }
        if (!isSelected) {
            handleVerifyError("ያልተመረጠ ቁጥር !!");
            return;
        }
        if (!gameState) {
            handleVerifyError("No active game.");
            return;
        }

        const cardIndices = [cardIndexToVerify];

        if (cardIndices.length === 1) {
            const cardIndex = cardIndices[0];
            const card = cards[cardIndex - 1];
            if (!card || card.length !== 5 || card.some((row) => row.length !== 5)) {
                setCheckingBingo(false);
                return;
            }
            const patternsToCheck = selectedPattern.split(',').map(p => p.trim());
            let winningResult = null;
            let matchedPattern = ""; // Capture the actual game pattern name (e.g. "any_line")
            let matchedButNotLast = false;
            const lastCalledNumber = currentNumber?.number;

            for (const pattern of patternsToCheck) {
                const result = verifyCardWin(card, calledNumbers, pattern as any);

                if (result.valid) {
                    const isInPattern = result.winningPositions?.some(([r, c]) => card[r][c] === lastCalledNumber);
                    if (isInPattern) {
                        winningResult = result;
                        matchedPattern = pattern;
                        break;
                    } else {
                        matchedButNotLast = true;
                    }
                }
            }

            if (!winningResult && matchedButNotLast) {
                audioManager.playDrop();
            }

            setVerifiedCardData({
                cardIndex,
                cardGrid: card,
                calledNumbers: calledNumbers.map(c => c.number),
                winningPositions: winningResult?.winningPositions,
                isWinner: !!winningResult,
                pattern: winningResult?.pattern,
            });

            if (winningResult) {
                setGameWon(true);
                setVerifiedWinners((prev) => [...new Set([...prev, cardIndex])]);
                playWinAudioSequence();
                setTimeout(() => { if (isAutoPlaying) stopAutoPlay(); }, 500);
                if (winningResult && gameState && matchedPattern) {
                    setIsActionLoading(true);
                    try {
                        await claimWin(gameState.id, cardIndex, matchedPattern);
                    } catch (error) {
                        console.error('[FRONTEND] backend verify error', error);
                    } finally {
                        setIsActionLoading(false);
                    }
                }
            } else {
                setBlockedCards(prev => [...new Set([...prev, cardIndex])]);
            }
            return;
        }
    };

    const handleNewGame = async () => {
        if (isAutoPlaying) stopAutoPlay();
        
        // Close current active game if it exists to ensure a clean start
        if (gameState?.id) {
            try {
                await closeGame(gameState.id);
            } catch (error) {
                console.warn("Failed to close existing game:", error);
            }
        }

        setCalledNumbers([]);
        setSelectedCards([]);
        setCurrentNumber(null);
        setFlyingNumber(null);
        setErrorMessage(null);
        setWinnerDisplay(null);
        setVerifiedCardData(null);
        setCheckCardNumbers([""]);
        setCheckingBingo(false);
        setBlockedCards([]);
        setGameWon(false);
        setVerifiedWinners([]);
        setGameState(null); // Explicitly clear game state
        setCurrentView("setup");
    };

    // Security State
    const [securityStrikes, setSecurityStrikes] = useState<number>(0);

    const handleManualAdd = async () => {
        if (!manualInput.trim()) return;

        // 1. Regex Validation (Prevent SQL Injection / XSS chars)
        // Allow only numbers, commas, and spaces
        const isValidFormat = /^[0-9,\s]+$/.test(manualInput);

        if (!isValidFormat) {
            setManualInput("");
            handleSecurityViolation("እባኮትን ቁጥሩን አንድ በአንድ/ በ ',' እየለያዩ ያስገቡ");
            return;
        }

        const numbersStr = manualInput.split(/[\s,]+/);
        const validNumbers: number[] = [];

        // 2. Range Validation
        for (const s of numbersStr) {
            if (!s.trim()) continue; // Skip empty
            const n = parseInt(s.trim(), 10);

            if (isNaN(n) || n < 1 || n > 150) {
                setManualInput("");
                handleSecurityViolation("የተሳሳተ ምዝገባ!!");
                return;
            }

            validNumbers.push(n);
        }

        if (validNumbers.length === 0 && numbersStr.some(s => s.trim())) {
            // If we had input but no valid numbers (e.g. all out of range), strike.
            setManualInput("");
            handleSecurityViolation("የተሳሳተ ምዝገባ!!");
            return;
        }

        // Reset strikes on successful valid input layout processing
        // (Optional: reset strikes? User said "keep the malicious activity for the 3rd time", usually implies consecutive)
        // I will NOT reset strikes to be strict, or maybe I should? "Consecutive" usually means reset on success.
        // Let's assume consecutive for "keep the activity".
        setSecurityStrikes(0);

        // Calculate costs
        const currentCount = selectedCards.length;
        const newEffectiveCount = new Set([...selectedCards, ...validNumbers]).size;
        const addedCount = newEffectiveCount - currentCount;

        if (addedCount > 0 && !canSelectCards(currentCount, addedCount)) {
            setErrorMessage("እባኮትን ተጨማሪ ፓኬጅ ይሙሉ !!");
            return;
        }

        setSelectedCards((prev) => {
            const newSet = new Set(prev);
            validNumbers.forEach((n) => newSet.add(n));
            return Array.from(newSet).sort((a, b) => a - b);
        });
        setManualInput("");
    };

    const handleSecurityViolation = async (msg: string) => {
        setErrorMessage(msg);
        const newStrikes = securityStrikes + 1;
        setSecurityStrikes(newStrikes);

        if (newStrikes >= 3) {
            setErrorMessage("Security Violation: Closing App...");
            // Wait a brief moment to show message then quit
            setTimeout(() => {
                window.close(); // For web, this usually only works if the window was opened via script, but it's the standard.
            }, 1000);
        }
    };

    const toggleCardSelection = (cardIndex: number): void => {
        if (lockedCards.includes(cardIndex)) return;

        // Check Balance Logic (Training Mode Allowed via canSelectCards)
        if (!selectedCards.includes(cardIndex)) {
            if (!canSelectCards(selectedCards.length, 1)) {
                setErrorMessage("እባኮትን ተጨማሪ ፓኬጅ ይሙሉ !!");
                return;
            }
        }

        try {
            audioManager.playPop();
        } catch (e) { }

        const flyingId = Date.now() + Math.random();
        setManualFlyingNumbers(prev => [...prev, { id: flyingId, number: cardIndex }]);
        setTimeout(() => {
            setManualFlyingNumbers(prev => prev.filter(item => item.id !== flyingId));
        }, 2000);

        setSelectedCards((prev) =>
            prev.includes(cardIndex) ? prev.filter((c) => c !== cardIndex) : [...prev, cardIndex].sort((a, b) => a - b)
        );
    };

    const handleLockNumbers = () => {
        const numbers = manualInput.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n) && n >= 1 && n <= 150 && n !== 124);
        if (numbers.length > 0) {
            setLockedCards(prev => [...new Set([...prev, ...numbers])]);
            setSelectedCards(prev => prev.filter(n => !numbers.includes(n)));
            setManualInput('');
        }
    };

    const handleUnlockNumbers = () => {
        const numbers = manualInput.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n) && n >= 1 && n <= 150 && n !== 124);
        const notLocked = numbers.filter(n => !lockedCards.includes(n));
        if (notLocked.length > 0) {
            setErrorMessage(`${notLocked.join(', ')} አልተቆለፈም !`);
            setManualInput('');
            return;
        }
        if (numbers.length > 0) {
            setLockedCards(prev => prev.filter(n => !numbers.includes(n)));
            setManualInput('');
        }
    };

    if (currentView === "patterns") {
        return (
            <div className={`figma-app patterns-view ${isDarkMode ? "dark-mode" : "bright-mode"}`}>
                <div className="h-12 bg-slate-900 flex items-center justify-between px-6 border-b border-slate-800 shadow-lg">
                    <span className="text-white font-black tracking-tighter text-xl">HERMATA <span className="text-red-500">BINGO</span></span>
                    <div className="flex gap-4">
                        <button onClick={() => handleMenuClick("winningPattern")} className="px-3 py-1 rounded bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">Pattern</button>
                        <button onClick={() => handleMenuClick("audit")} className="px-3 py-1 rounded bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">Audit</button>
                        <button onClick={() => handleMenuClick("settings")} className="px-3 py-1 rounded bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">Settings</button>
                    </div>
                </div>
                <div className="app-background">
                    <img src={import.meta.env?.DEV ? "/assets/images/background.webp" : "./assets/images/background.webp"} className="w-full h-full object-cover object-bottom brightness-[0.25]" />
                </div>
                <WinningPatternPage selectedPattern={selectedPattern} onSelectPattern={(pattern) => setSelectedPattern(pattern)} onClose={() => setCurrentView("setup")} />
            </div>
        );
    }

    if (currentView === "settings") {
        return (
            <Settings onClose={() => setCurrentView("setup")} cardCost={cardCost} hostPercentage={hostPercentage} language={language} isDarkMode={isDarkMode}
                balance={balance} selectedCardsCount={selectedCards.length}
                onUpdateSettings={(settings) => {
                    const newCost = Math.max(20, settings.cardCost);
                    const newPercentage = Math.max(1, settings.hostPercentage);
                    setCardCost(newCost);
                    setHostPercentage(newPercentage);
                    setLanguage(settings.language);
                    setIsDarkMode(settings.isDarkMode);
                    localStorage.setItem("bingo_cardCost", newCost.toString());
                    localStorage.setItem("bingo_hostPercentage", newPercentage.toString());
                }}
            />
        );
    }

    if (currentView === "audit") {
        return <AuditPage onClose={() => setCurrentView("setup")} onRepeatLastGame={handleRepeatLastGame} user={currentUser} />;
    }

    // Setup View
    if (currentView === "setup") {
        return (
            <div className={`figma-app ${isDarkMode ? "dark-mode" : "bright-mode"}`}>
                {/* ... Background ... */}
                <div className="app-background">
                    <img src={import.meta.env?.DEV ? "/assets/images/background.webp" : "./assets/images/background.webp"} className="w-full h-full object-cover object-bottom brightness-[0.25]" />
                </div>

                {/* Error Message Toast */}
                {errorMessage && (
                    <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-[100] min-w-[300px] text-center px-8 py-4 rounded-2xl bg-gradient-to-r from-red-600/95 to-red-800/95 backdrop-blur-xl border-2 border-red-400/50 shadow-[0_0_30px_rgba(220,38,38,0.6)] text-white font-black text-2xl animate-pulse flex items-center justify-center gap-4">
                        <span className="text-4xl">⚠️</span>
                        <span style={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>{errorMessage}</span>
                    </div>
                )}

                {/* Back Button */}
                <button
                    onClick={onBack}
                    className="absolute top-6 right-6 w-10 h-10 rounded-full border border-gray-600 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all z-50"
                    title="Return to Profile"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                </button>

                <div className="content-container flex flex-col items-center justify-start p-2">


                    <div className="w-[95vw] space-y-4">
                        {/* Card Selection Grid and Manual Input */}
                        <div className="glass-panel p-4 border border-white/10 shadow-2xl backdrop-blur-xl bg-slate-900/80">
                            {/* ... Grid ... */}
                            <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-2">
                                <h3 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">Select Cards</h3>
                                <div className="px-4 py-2 bg-white/5 rounded-full border border-white/10">
                                    <span className="text-lg text-yellow-400 font-semibold">Selected: {selectedCards.length} cards</span>
                                </div>
                            </div>

                            <div className="card-selection-grid p-2 overflow-y-auto max-h-[15vw] w-full bg-black/60 rounded-xl border border-white/20 shadow-inner custom-scrollbar">
                                <div className="grid grid-cols-[repeat(17,minmax(0,1fr))] gap-1 w-full">
                                    {Array.from({ length: 150 }, (_, i) => i + 1).map(cardIndex => (
                                        <button key={cardIndex} onClick={() => toggleCardSelection(cardIndex)}
                                            disabled={lockedCards.includes(cardIndex) || blockedCards.includes(cardIndex)}
                                            className={`aspect-square rounded-md font-black text-[2.2vw] leading-none transaction-all duration-200 flex items-center justify-center relative border
                                   ${lockedCards.includes(cardIndex) ? "bg-gray-900/50 text-gray-600 border-gray-800" :
                                                    blockedCards.includes(cardIndex) ? "bg-red-900/40 text-red-500 border-red-900/50" :
                                                        selectedCards.includes(cardIndex) ? "bg-yellow-400 text-black border-yellow-300 shadow-[0_0_5px_rgba(250,204,21,0.5)] z-10" :
                                                            "bg-black text-white border-white/10 hover:bg-gray-800 hover:border-white/30"
                                                }`}
                                        >
                                            {cardIndex}
                                            {blockedCards.includes(cardIndex) && <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg"><span className="text-[8px] text-red-400">🚫</span></div>}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Manual Input Area */}
                            <div className="mt-4 border-t border-white/10 pt-4 overflow-x-auto pb-2">
                                <div className="flex items-center justify-center gap-4 min-w-max">
                                    <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-gradient-to-br from-slate-800/80 to-slate-900/80 border border-cyan-500/30 shadow-xl">
                                        <input type="text" value={manualInput} onChange={(e) => setManualInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleManualAdd()} placeholder="1, 5..." className="w-48 bg-black/40 border border-cyan-500/20 rounded-xl px-4 py-2 text-white text-lg font-bold placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50" />
                                        <button onClick={handleManualAdd} disabled={!manualInput.trim()} className="px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:from-gray-700 disabled:to-gray-600 disabled:text-gray-500 text-white rounded-xl font-bold shadow-lg transition-all active:scale-95 text-base disabled:cursor-not-allowed">ጨምር</button>
                                    </div>
                                    {/* Lock/Unlock */}
                                    <div className="flex gap-2">
                                        <button onClick={handleLockNumbers} disabled={!manualInput.trim()} className="px-5 py-2.5 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-xl font-bold shadow-lg text-base flex items-center gap-2">ቆልፍ</button>
                                        <button onClick={handleUnlockNumbers} disabled={!manualInput.trim()} className="px-5 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-bold shadow-lg text-base flex items-center gap-2">ክፈት</button>
                                    </div>
                                    <div className="w-px h-10 bg-white/20"></div>
                                    {/* Bulk */}
                                    <div className="flex gap-2">
                                        <button onClick={() => {
                                            // Check if balance is 0 or insufficient
                                            if (balance === 0 || balance < cardCost) {
                                                setErrorMessage("እባኮትን ተጨማሪ ፓኬጅ ይሙሉ !!");
                                                return;
                                            }

                                            const all = Array.from({ length: 150 }, (_, i) => i + 1).filter(n => !lockedCards.includes(n));
                                            if (canSelectCards(0, all.length)) {
                                                setSelectedCards(all);
                                            } else {
                                                setErrorMessage("እባኮትን ተጨማሪ ፓኬጅ ይሙሉ !!");
                                            }
                                        }} className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold shadow-lg text-base hover:scale-105 border border-blue-400/20 flex items-center gap-2">ሁሉንም</button>
                                        <button onClick={() => setSelectedCards([])} className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-xl font-bold shadow-lg text-base hover:scale-105 border border-red-400/20 flex items-center gap-2">አጽዳ</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Card Cost Adjuster & Start Button */}
                        <div className="flex flex-col items-center justify-center pt-1 pb-4 gap-4">
                            {/* Cost Adjuster - Compact */}
                            <div className="flex items-center justify-between bg-slate-900/90 px-6 py-2 rounded-full border border-white/20 shadow-xl min-w-[180px] backdrop-blur-sm">
                                <button
                                    onClick={() => {
                                        setCardCost(prev => {
                                            const newVal = Math.max(20, prev - 10);
                                            localStorage.setItem("bingo_cardCost", newVal.toString());
                                            return newVal;
                                        });
                                    }}
                                    className="w-12 h-12 flex items-center justify-center bg-slate-700 hover:bg-slate-600 text-white rounded-xl hover:scale-110 active:scale-95 transition-all text-3xl font-black border-2 border-white/20 shadow-lg"
                                >
                                    -
                                </button>
                                <span className="text-3xl font-black text-white px-6 font-mono drop-shadow-lg">{cardCost}</span>
                                <button
                                    onClick={() => {
                                        const nextCost = cardCost + 10;
                                        if (selectedCards.length > 2 && (selectedCards.length * nextCost * (hostPercentage / 100)) > balance) {
                                            setErrorMessage("እባኮትን ተጨማሪ ፓኬጅ ይሙሉ !!");
                                            return;
                                        }
                                        setCardCost(nextCost);
                                        localStorage.setItem("bingo_cardCost", nextCost.toString());
                                    }}
                                    className="w-12 h-12 flex items-center justify-center bg-slate-700 hover:bg-slate-600 text-white rounded-xl hover:scale-110 active:scale-95 transition-all text-3xl font-black border-2 border-white/20 shadow-lg"
                                >
                                    +
                                </button>
                            </div>

                            <button onClick={startGame} disabled={selectedCards.length === 0 || isActionLoading} className="group relative px-12 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl font-black text-2xl shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:shadow-[0_0_30px_rgba(16,185,129,0.6)] disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 overflow-hidden border-2 border-green-400/30">
                                <span className="relative flex items-center gap-3"><span className="text-3xl">▶</span>{isActionLoading ? 'Processing...' : 'ጨዋታው ይጀመር'}</span>
                            </button>
                        </div>

                        {manualFlyingNumbers.map(item => <ManualSelectionFlyingNumber key={item.id} number={item.number} />)}
                    </div>
                </div>
            </div >
        );
    }

    // Game View
    if (currentView === "game") {
        return (
            <div className={`h-full w-full flex flex-col overflow-hidden ${isDarkMode ? "dark-mode" : "bright-mode"}`}>
                <div className="flex-shrink-0 h-10 bg-slate-800 flex items-center px-4 border-b border-slate-700">
                    <span className="text-white font-bold">Bingo Game</span>
                </div>
                {isReshuffling && (
                    <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-8">
                        <img
                            src={import.meta.env?.DEV ? "/assets/images/reshuffle.gif" : "./assets/images/reshuffle.gif"}
                            alt="Reshuffling..."
                            className="max-w-full max-h-full object-contain drop-shadow-2xl"
                        />
                    </div>
                )}
                {showFlyingNumber && flyingNumber && <FlyingNumber number={flyingNumber.number} letter={flyingNumber.letter} />}
                <div className="absolute inset-0 -z-10 bg-slate-900"><img src={import.meta.env?.DEV ? "/assets/images/background.webp" : "./assets/images/background.webp"} alt="Background" className="w-full h-full object-cover object-bottom brightness-[0.25]" /></div>



                <div className="flex-1 min-h-0 flex flex-col p-2 sm:p-4 gap-2 sm:gap-4 overflow-hidden relative z-10">
                    <div className="flex-shrink-0 glass-panel py-2 px-4 rounded-full flex justify-between items-center shadow-lg border border-white/20">
                        <div className="flex items-center gap-4">
                            <h1 className="text-sm sm:text-base font-bold text-white hidden sm:block">BINGO 150</h1>
                            <div className="h-4 w-px bg-white/10"></div>
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] text-blue-400 font-bold uppercase">Balance:</span>
                                <span className="text-xs font-black text-white">{balance.toLocaleString()} ETB</span>
                            </div>
                            <div className="h-4 w-px bg-white/10"></div>
                            <div className="text-yellow-300 text-xs sm:text-sm">Pattern: <span className="font-bold text-white">{selectedPattern}</span></div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="text-gray-300 text-[10px] sm:text-xs font-medium bg-black/20 px-3 py-1 rounded-full border border-white/10 hidden sm:flex gap-2"><span className="text-white">Cards: {selectedCards.length}</span><span className="text-white">Called: {calledNumbers.length}/75</span></div>
                            <button onClick={() => { stopAutoPlay(); setCurrentView("setup"); }} disabled={calledNumbers.length > 0} className="px-3 py-1 bg-red-600 text-white rounded-full text-xs font-bold hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed border border-white/10 shadow-md">EXIT</button>
                        </div>
                    </div>

                    <div className="flex-1 min-h-0 flex gap-2 sm:gap-4">
                        <div className="flex-1 flex flex-col gap-2 min-h-0 overflow-hidden">
                            <div className="flex-1 min-h-0 overflow-hidden">
                                <NumberGrid calledNumbers={calledNumbers} currentNumber={currentNumber} />
                            </div>
                            <div className="h-[32%] min-h-[220px] flex-shrink-0 flex gap-2">
                                <div className="glass-panel p-2 space-y-2 flex-shrink-0 w-64 flex flex-col justify-center h-full">
                                    <button onClick={isAutoPlaying ? stopAutoPlay : startAutoPlay} disabled={(gameWon && verifiedWinners.length < 3) || allNumbersCalled || isStartingRef.current} className={`w-full py-2 ${isAutoPlaying ? 'bg-orange-600 hover:bg-orange-500' : 'bg-blue-600 hover:bg-blue-500'} text-white rounded-lg font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}>{isAutoPlaying ? "⏸ አቁም" : "▶ ጀምር"}</button>
                                    <button onClick={() => { setCheckingBingo(true); }} disabled={isAutoPlaying || calledNumbers.length === 0} className="w-full py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded-lg font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">🏆 አረጋግጥ</button>
                                    <button onClick={handleRefresh} disabled={gameWon || isAutoPlaying || allNumbersCalled} className="w-full py-2 bg-blue-800 hover:bg-blue-700 text-white rounded-lg font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">🔄 በውዝ</button>
                                    <button onClick={handleNewGame} disabled={isAutoPlaying} className="w-full py-2 bg-red-800 hover:bg-red-700 text-white rounded-lg font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">አዲስ ጫወታ</button>
                                </div>
                                <div className="flex-1 flex gap-2 min-w-0 h-full">
                                    {/* Area 1: Stacked Stats (Pot & Cost) */}
                                    <div className="w-64 flex flex-col gap-2">
                                        <div className="glass-panel flex-1 flex flex-col justify-center items-center p-2 relative overflow-hidden">
                                            <div className="text-center relative z-10">
                                                <div className="text-white/60 text-xs uppercase font-bold tracking-wider mb-1">ደራሽ</div>
                                                <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-yellow-400 drop-shadow-lg">{Math.round(cardCost * selectedCards.length * (1 - hostPercentage / 100))}</div>
                                                <div className="text-white/40 text-xs font-bold mt-1">ETB</div>
                                            </div>
                                        </div>
                                        <div className="glass-panel flex-1 flex flex-col justify-center items-center p-2 relative overflow-hidden">
                                            <div className="text-center relative z-10">
                                                <div className="text-white/60 text-xs uppercase font-bold tracking-wider mb-1">የመደብ ዋጋ</div>
                                                <div className="text-3xl sm:text-4xl md:text-5xl font-bold text-yellow-400 drop-shadow-lg">{cardCost}</div>
                                                <div className="text-white/40 text-xs font-bold mt-1">ETB</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Area 2: Side-by-Side Status (Countdown & Current Number) */}
                                    <div className="flex-1 flex gap-2">
                                        <div className="glass-panel w-[35%] flex flex-col justify-center items-center p-2 relative overflow-hidden">
                                            {isAutoPlaying ? <AutoPlayCountdown seconds={countdown} /> : <span className="text-3xl text-gray-500 font-bold uppercase tracking-widest">Ready</span>}
                                        </div>
                                        <div className="glass-panel flex-1 flex items-center justify-center relative overflow-hidden group bg-gradient-to-br from-gray-900 to-black">
                                            {currentNumber ? (
                                                <div className="flex items-center gap-4 sm:gap-8 relative z-10">
                                                    <span className={`text-8xl sm:text-9xl md:text-[10rem] font-black drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] 
                                                        ${currentNumber.letter === 'B' ? 'text-red-500' :
                                                            currentNumber.letter === 'I' ? 'text-blue-500' :
                                                                currentNumber.letter === 'N' ? 'text-green-500' :
                                                                    currentNumber.letter === 'G' ? 'text-purple-500' : 'text-orange-500'
                                                        }`}
                                                        style={{ textShadow: '2px 2px 0px #fff' }}
                                                    >
                                                        {currentNumber.letter}
                                                    </span>
                                                    <span className="text-8xl sm:text-9xl md:text-[10rem] font-black text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
                                                        style={{ textShadow: '0 0 20px rgba(255,255,255,0.3)' }}
                                                    >
                                                        {currentNumber.number}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-center gap-4 opacity-50">
                                                    {['B', 'I', 'N', 'G', 'O'].map((l, i) => (
                                                        <span key={i} className={`text-6xl sm:text-7xl md:text-8xl font-black drop-shadow-xl ${l === 'B' ? 'text-red-600' : l === 'I' ? 'text-blue-600' : l === 'N' ? 'text-green-600' : l === 'G' ? 'text-purple-600' : 'text-orange-600'
                                                            }`} style={{ textShadow: '1px 1px 0px rgba(255,255,255,0.2)' }}>{l}</span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {verifyErrorMsg && <VerifyErrorModal message={verifyErrorMsg} onDismiss={onDismissVerifyError} />}
                {checkingBingo && <VerificationDialog cardIndex={verifiedCardData?.cardIndex || 0} cardGrid={verifiedCardData?.cardGrid || []} calledNumbers={verifiedCardData?.calledNumbers || []} winningPositions={verifiedCardData?.winningPositions} isWinner={verifiedCardData?.isWinner || false} pattern={verifiedCardData?.pattern} currentNumber={currentNumber} inputValue={checkCardNumbers[0] || ''} onInputChange={(val) => setCheckCardNumbers([val])} onVerifyNext={() => { setVerifiedCardData(null); verifyBingo(); }} onClose={() => { setCheckingBingo(false); setCheckCardNumbers([""]); setVerifiedCardData(null); }} disabled={!!verifyErrorMsg} />}
                {winnerDisplay && (
                    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/80 backdrop-blur-sm" onClick={() => setWinnerDisplay(null)}>
                        <div className="bg-yellow-400 text-black p-8 rounded-3xl shadow-2xl text-center relative z-10 border-4 border-white animate-bounce-slow max-w-2xl mx-4">
                            <span className="block text-5xl md:text-7xl font-black mb-4">BINGO!</span>
                            <span className="block text-2xl md:text-3xl font-bold">Card #{winnerDisplay.cardIndex}</span>
                            <span className="block text-xl md:text-2xl mt-2 opacity-80">{winnerDisplay.pattern}</span>
                        </div>
                        <img ref={winnerGifRef} src={import.meta.env?.DEV ? "/assets/images/win1.gif" : "./assets/images/win1.gif"} alt="Fireworks" className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none" />
                        <audio ref={winnerAudioRef} src={import.meta.env?.DEV ? "/assets/audio/amaharic/winnerAm.MP3" : "./assets/audio/amaharic/winnerAm.MP3"} />
                    </div>
                )}
            </div>
        );
    }

    return null;
};

export default BingoGame;
