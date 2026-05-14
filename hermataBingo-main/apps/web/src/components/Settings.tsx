// src/renderer/components/Settings.tsx
import React, { useState, useEffect } from "react";

interface SettingsProps {
  onClose: () => void;
  cardCost: number;
  hostPercentage: number;
  language: string;
  isDarkMode: boolean;
  balance: number;
  selectedCardsCount: number;
  onUpdateSettings: (settings: {
    cardCost: number;
    hostPercentage: number;
    language: string;
    isDarkMode: boolean;
  }) => void;
}

const Settings: React.FC<SettingsProps> = ({
  onClose,
  cardCost,
  hostPercentage,
  language,
  isDarkMode,
  balance,
  selectedCardsCount,
  onUpdateSettings,
}) => {
  const [localCardCost, setLocalCardCost] = useState<string>(cardCost.toString());
  const [localHostPercentage, setLocalHostPercentage] = useState<string>(hostPercentage.toString());
  const [localLanguage, setLocalLanguage] = useState(language);
  const [localIsDarkMode, setLocalIsDarkMode] = useState(isDarkMode);

  const [showCommission, setShowCommission] = useState(false);
  const [percentageError, setPercentageError] = useState<string | null>(null);
  const [costError, setCostError] = useState<string | null>(null);
  const [securityStrikes, setSecurityStrikes] = useState(0);

  useEffect(() => {
    setLocalCardCost(cardCost.toString());
    setLocalHostPercentage(hostPercentage.toString());
    setLocalLanguage(language);
    setLocalIsDarkMode(isDarkMode);
  }, [cardCost, hostPercentage, language, isDarkMode]);

  const handleSecurityViolation = async (setError: (msg: string | null) => void, msg: string) => {
    setError(msg);
    const newStrikes = securityStrikes + 1;
    setSecurityStrikes(newStrikes);

    if (newStrikes >= 3) {
      window.close();
    }
  };

  const handlePercentageChange = (val: string) => {
    if (!/^\d*$/.test(val)) {
      handleSecurityViolation(setPercentageError, "Numbers only!");
    } else {
      setPercentageError(null);
    }
    const num = parseInt(val, 10);
    if (val !== "" && !isNaN(num) && (num < 0 || num > 100)) return;
    setLocalHostPercentage(val);
  };

  const handleCostChange = (val: string) => {
    if (!/^\d*$/.test(val)) {
      handleSecurityViolation(setCostError, "Numbers only!");
    } else {
      setCostError(null);
    }
    setLocalCardCost(val);
  };

  // Helper to increment/decrement values
  const adjustValue = (setter: React.Dispatch<React.SetStateAction<string>>, currentVal: string, delta: number, min = 0, max = 1000) => {
    const val = parseInt(currentVal) || 0;
    const newVal = Math.min(max, Math.max(min, val + delta));
    setter(newVal.toString());
  };

  const handleSave = () => {
    const newCost = parseInt(localCardCost) || 0;
    const newPercentage = parseInt(localHostPercentage) || 0;

    // Validation Logic
    if (selectedCardsCount > 2 && ((hostPercentage / 100) * selectedCardsCount * newCost) > balance) {
      handleSecurityViolation(setCostError, "እባኮትን ተጨማሪ ፓኬጅ ይሙሉ !!");
      return;
    }
    if (newCost < 20) {
      setCostError("Min cost is 20!");
      return;
    }
    if (newPercentage <= 0) {
      handleSecurityViolation(setPercentageError, "Min commission is 1%!");
      return;
    }

    onUpdateSettings({
      cardCost: newCost,
      hostPercentage: newPercentage,
      language: localLanguage,
      isDarkMode: localIsDarkMode,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">

      {/* Background Layer */}
      <div className="absolute inset-0 -z-10">
        <img
          src={import.meta.env?.DEV ? "/assets/images/background.webp" : "./assets/images/background.webp"}
          alt="Background"
          className="w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-slate-900/80"></div>
      </div>

      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-scaleIn transform transition-all">

        {/* Header */}
        <div className="bg-slate-800 p-6 border-b border-slate-700 flex justify-between items-center">
          <h2 className="text-2xl font-black text-white flex items-center gap-3">
            <span className="text-blue-500">⚙️</span> Settings
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-700 hover:bg-red-500 text-slate-300 hover:text-white flex items-center justify-center transition-all"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-8 space-y-8">

          {/* 1. Host Commission (Top) */}
          <div className="space-y-3">
            {!showCommission ? (
              <button
                onClick={() => setShowCommission(true)}
                className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-blue-400 font-bold rounded-2xl border border-slate-600 border-dashed hover:border-blue-500 transition-all flex items-center justify-center gap-2 group"
              >
                <span className="bg-blue-500/20 text-blue-400 w-6 h-6 rounded flex items-center justify-center group-hover:bg-blue-500 group-hover:text-white transition-colors">+</span>
                Configure Host Commission
              </button>
            ) : (
              <div className="bg-slate-950/50 p-4 rounded-2xl border border-blue-500/30 animate-fadeIn">
                <div className="flex justify-between items-baseline mb-3">
                  <label className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                    Host Commission
                  </label>
                  <button onClick={() => setShowCommission(false)} className="text-xs text-red-400 hover:text-red-300 font-bold">Hide</button>
                </div>

                {/* Custom Number Input with Buttons */}
                <div className="flex items-center gap-2">
                  <button onClick={() => adjustValue(setLocalHostPercentage, localHostPercentage, -1, 0, 100)} className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xl border border-slate-600">-</button>

                  <div className="relative flex-1">
                    <input
                      type="number"
                      value={localHostPercentage}
                      onChange={(e) => handlePercentageChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-600 rounded-xl py-2 pl-4 pr-10 text-white text-2xl font-bold text-center focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">%</span>
                  </div>

                  <button onClick={() => adjustValue(setLocalHostPercentage, localHostPercentage, 1, 0, 100)} className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xl border border-slate-600">+</button>
                </div>

                {percentageError && <p className="text-red-500 text-xs mt-2 text-center font-bold">{percentageError}</p>}
              </div>
            )}
          </div>

          {/* 2. Card Cost */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">
              Card Price (የመደብ ዋጋ)
            </label>

            <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-2xl p-2">
              <button onClick={() => adjustValue(setLocalCardCost, localCardCost, -5, 0)} className="w-12 h-12 rounded-xl bg-slate-800 hover:bg-red-500/20 text-white hover:text-red-400 font-black text-2xl transition-colors">-</button>

              <div className="relative flex-1">
                <input
                  type="number"
                  value={localCardCost}
                  onChange={(e) => handleCostChange(e.target.value)}
                  className="w-full bg-transparent border-none text-center text-white text-3xl font-black focus:ring-0 outline-none"
                  placeholder="0"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-600 uppercase tracking-wider pointer-events-none">ETB</span>
              </div>

              <button onClick={() => adjustValue(setLocalCardCost, localCardCost, 5, 0)} className="w-12 h-12 rounded-xl bg-slate-800 hover:bg-green-500/20 text-white hover:text-green-400 font-black text-2xl transition-colors">+</button>
            </div>

            {costError && <p className="text-red-500 text-xs text-center font-bold mt-1 bg-red-900/20 p-1 rounded">{costError}</p>}
          </div>

          {/* 3. Language & Theme Row */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Language</label>
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-700">
                <button onClick={() => setLocalLanguage('am')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${localLanguage === 'am' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>AM</button>
                <button onClick={() => setLocalLanguage('en')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${localLanguage === 'en' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>EN</button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Mode</label>
              <button
                onClick={() => setLocalIsDarkMode(!localIsDarkMode)}
                className={`w-full py-2 h-[42px] rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all border ${localIsDarkMode ? 'bg-slate-800 border-slate-600 text-yellow-400' : 'bg-white border-white text-slate-900'}`}
              >
                {localIsDarkMode ? '🌙 Dark' : '☀️ Light'}
              </button>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-950 border-t border-slate-800 flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition-all">
            Cancel
          </button>
          <button onClick={handleSave} className="flex-[2] py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg transition-all active:scale-[0.98]">
            Save Changes
          </button>
        </div>

      </div>
    </div>
  );
};

export default Settings;