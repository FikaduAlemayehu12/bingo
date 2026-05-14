// src/renderer/components/WinningPatternPage.tsx
import React, { useState, useEffect, Component } from "react";

interface WinningPattern {
  id: string;
  name: string;
  description: string;
  cells: number[];
}

interface WinningPatternPageProps {
  selectedPattern: string;
  onSelectPattern: (pattern: string) => void;
  onClose: () => void;
}

class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean; error: string | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-red-800 text-white">
          <h1 className="text-3xl font-bold mb-4">⚠️ Something went wrong</h1>
          <p className="text-lg">{this.state.error}</p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-4 bg-yellow-500 hover:bg-yellow-600 text-black font-semibold px-6 py-2 rounded-lg shadow-md transition-all"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const WinningPatternPage: React.FC<WinningPatternPageProps> = ({ onSelectPattern, onClose }) => {
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    console.log("🟢 WinningPatternPage mounted.");
    return () => console.log("🔴 WinningPatternPage unmounted.");
  }, []);

  const patterns: WinningPattern[] = [
    {
      id: "any_line",
      name: "Any Line",
      description: "Any horizontal, vertical, or diagonal line",
      cells: [0, 1, 2, 3, 4], // Representative visual (top row)
    },
    {
      id: "four_corners",
      name: "Four Corners",
      description: "The 4 corner cells",
      cells: [0, 4, 20, 24],
    },
    {
      id: "blackout",
      name: "Blackout",
      description: "Fill entire card",
      cells: Array.from({ length: 25 }, (_, i) => i),
    },
    {
      id: "cross",
      name: "Cross",
      description: "Full cross shape through center",
      cells: [2, 7, 10, 11, 12, 13, 14, 17, 22],
    },
    {
      id: "large_diamond",
      name: "Large Diamond",
      description: "Large diamond shape",
      cells: [2, 6, 8, 10, 14, 16, 18, 22],
    },
    {
      id: "outside_edge",
      name: "Outside Edge",
      description: "Outer frame",
      cells: [0, 1, 2, 3, 4, 5, 9, 10, 14, 15, 19, 20, 21, 22, 23, 24],
    },
    {
      id: "letter_t",
      name: "Letter T",
      description: "T shape",
      cells: [0, 1, 2, 3, 4, 7, 12, 17, 22],
    },
    {
      id: "letter_l",
      name: "Letter L",
      description: "L shape",
      cells: [0, 5, 10, 15, 20, 21, 22, 23, 24],
    },
    {
      id: "letter_x",
      name: "Letter X",
      description: "X shape",
      cells: [0, 4, 6, 8, 12, 16, 18, 20, 24],
    },
    {
      id: "small_diamond",
      name: "Small Diamond",
      description: "Small diamond shape",
      cells: [7, 11, 13, 17],
    },

  ];

  const toggleSelect = (id: string) => {
    try {
      console.log(`🟡 Toggling pattern: ${id}`);
      setSelected((prev) =>
        prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
      );
    } catch (err: any) {
      console.error("❌ Error in toggleSelect:", err);
    }
  };

  const selectAll = () => {
    try {
      console.log("🟢 SelectAll clicked.");
      if (selected.length === patterns.length) {
        console.log("🔹 Unselecting all patterns.");
        setSelected([]);
      } else {
        console.log("🔹 Selecting all patterns.");
        setSelected(patterns.map((p) => p.id));
      }
    } catch (err: any) {
      console.error("❌ Error in selectAll:", err);
    }
  };

  const handleDone = () => {
    try {
      console.log("✅ Done clicked. Selected patterns:", selected);
      if (selected.length > 0) {
        // Pass ALL selected patterns as comma-separated string
        // This allows checking if card wins ANY of the selected patterns
        onSelectPattern(selected.join(','));
      }
      onClose();
    } catch (err: any) {
      console.error("❌ Error in handleDone:", err);
    }
  };

  return (
    <ErrorBoundary>
      <div className="flex flex-col min-h-screen items-center justify-center py-6 text-white relative z-10">
        <h1 className="text-4xl font-black mb-2 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-wide uppercase">
          Select Winning Patterns
        </h1>
        <h2 className="text-lg text-gray-200 mb-8 font-medium tracking-wide drop-shadow-md">
          Choose one or multiple patterns to win
        </h2>

        <div className="flex gap-6 mb-8 z-20 sticky top-4 bg-black/40 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-2xl">
          <button
            onClick={selectAll}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg px-8 py-3 rounded-xl shadow-[0_0_15px_rgba(37,99,235,0.5)] transition-all hover:scale-105 active:scale-95 border border-blue-400/30 flex items-center gap-2"
          >
            {selected.length === patterns.length ? "❌ Unselect All" : "✅ Select All"}
          </button>

          <button
            onClick={handleDone}
            disabled={selected.length === 0}
            className={`
              font-bold text-lg px-8 py-3 rounded-xl shadow-lg transition-all transform flex items-center gap-2
              ${selected.length > 0
                ? "bg-green-600 hover:bg-green-500 text-white shadow-[0_0_20px_rgba(22,163,74,0.6)] hover:scale-105 active:scale-95 border border-green-400/30"
                : "bg-gray-700 text-gray-500 cursor-not-allowed border border-gray-600"
              }
            `}
          >
            Done {selected.length > 0 ? `(${selected.length})` : ""}
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-5 max-w-5xl px-8 w-full">
          {patterns.map((pattern) => (
            <div
              key={pattern.id}
              className={`relative flex flex-col items-center group w-full sm:w-[calc(20%-20px)] min-w-[120px] max-w-[140px]`}
              onClick={() => toggleSelect(pattern.id)}
            >
              <div
                className={`p-2 rounded-xl shadow-xl transition-all duration-200 w-full aspect-square flex flex-col items-center justify-center border-2 ${selected.includes(pattern.id)
                  ? "bg-slate-800 border-amber-400 scale-105 shadow-amber-500/20 z-10"
                  : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/20 hover:scale-105"
                  }`}
              >
                {/* BINGO Header */}
                <div className="grid grid-cols-5 gap-1 mb-1 w-full">
                  {["B", "I", "N", "G", "O"].map((letter) => (
                    <div
                      key={letter}
                      className="aspect-square flex items-center justify-center font-bold text-slate-300 text-[9px] bg-slate-900/50 rounded"
                    >
                      {letter}
                    </div>
                  ))}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-5 gap-1 w-full flex-1">
                  {Array.from({ length: 25 }, (_, i) => {
                    const isCenter = i === 12;
                    const isPattern = pattern.cells.includes(i);
                    return (
                      <div
                        key={i}
                        className={`aspect-square flex items-center justify-center text-[7px] font-bold rounded-sm transition-all duration-300 ${isPattern
                          ? "bg-amber-400 text-black shadow-sm"
                          : "bg-slate-700/50 text-slate-600"
                          } ${isCenter && !isPattern ? "bg-slate-700" : ""}`}
                      >
                        {isCenter && (
                          <span className={`${isPattern ? "text-black" : "text-slate-500"} text-[6px]`}>★</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Label */}
              <div className="mt-2 text-center">
                <h2 className={`text-sm font-medium transition-colors ${selected.includes(pattern.id) ? "text-amber-400" : "text-slate-300 group-hover:text-white"}`}>
                  {pattern.name}
                </h2>
                <div className="h-0.5 w-0 group-hover:w-full bg-amber-400 transition-all duration-300 mx-auto mt-1 opacity-0 group-hover:opacity-100"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default WinningPatternPage;