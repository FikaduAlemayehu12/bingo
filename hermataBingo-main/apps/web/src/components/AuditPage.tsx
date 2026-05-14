import React, { useState, useEffect } from "react";
import { getDetailedGameStats, type UserProfile } from "../api";
import {
  ChevronLeft,
  Search,
  RotateCcw,
  Eye,
  EyeOff,
  Calendar,
  Clock,
  LayoutGrid,
  ArrowRight,
  User
} from "lucide-react";
import { cn } from "../utils/cn";

interface AuditPageProps {
  onClose: () => void;
  onRepeatLastGame?: () => void;
  user: UserProfile | null;
}

const AuditPage: React.FC<AuditPageProps> = ({ onClose, onRepeatLastGame, user }) => {
  const getLocalDate = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const [fromDate, setFromDate] = useState<string>(getLocalDate());
  const [toDate, setToDate] = useState<string>(getLocalDate());
  const [logs, setLogs] = useState<any[]>([]);
  const [showPrivacy, setShowPrivacy] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [timeFilter, setTimeFilter] = useState<"All" | "AM" | "PM">("All");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const result = await getDetailedGameStats(fromDate, toDate);
      setLogs(result);
    } catch (error) {
      console.error("Failed to load detailed audit stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, []);

  const filteredLogs = logs.filter(log => {
    if (timeFilter === "All") return true;
    const hour = new Date(log.time).getHours();
    if (timeFilter === "AM") return hour < 12;
    if (timeFilter === "PM") return hour >= 12;
    return true;
  });

  const totalPages = Math.ceil(filteredLogs.length / rowsPerPage);
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const stats = logs.reduce((acc, log) => ({
    totalSpent: acc.totalSpent + log.collected,
    totalProfit: acc.totalProfit + log.houseAmount
  }), { totalSpent: 0, totalProfit: 0 });

  return (
    <div className="fixed inset-0 z-[60] flex bg-[#0f0f10] text-gray-200 font-sans animate-in fade-in duration-300">

      {/* --- LEFT SIDEBAR --- */}
      <div className="w-[340px] bg-[#161618] border-r border-white/5 flex flex-col p-6 shadow-2xl overflow-y-auto space-y-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
            <User className="text-red-500" size={18} />
          </div>
          <h2 className="text-red-400 text-xl font-black tracking-tight uppercase">
            የ {user?.username?.toUpperCase() || 'USER'} መረጃ
          </h2>
        </div>

        {/* User Info Fields */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-red-400/80 text-[10px] font-bold uppercase tracking-widest ml-1">የተጠቃሚ ስም :</label>
            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-bold shadow-inner">
              {user?.username || 'Tt2'}
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-red-400/80 text-[10px] font-bold uppercase tracking-widest ml-1">የቤቱ ስም :</label>
            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white font-bold shadow-inner uppercase">
              {user?.username?.toUpperCase() || 'USER'}
            </div>
          </div>
        </div>

        {/* Date Filter Panel */}
        <div className="bg-white/5 rounded-2xl p-5 border border-white/10 shadow-xl space-y-5">
          <div className="flex items-center gap-2 text-red-400 font-black text-xs uppercase tracking-wider border-b border-white/5 pb-3">
            <Calendar size={14} />
            ቀን ይምረጡ :
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between group">
              <span className="text-white/60 text-xs font-bold">ከ :</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-black/40 border border-white/10 text-white text-xs rounded-lg p-2.5 w-40 outline-none focus:border-red-500/50 transition-colors font-bold"
              />
            </div>
            <div className="flex items-center justify-between group">
              <span className="text-white/60 text-xs font-bold">እስከ :</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-black/40 border border-white/10 text-white text-xs rounded-lg p-2.5 w-40 outline-none focus:border-red-500/50 transition-colors font-bold"
              />
            </div>
          </div>

          <button
            onClick={handleSearch}
            className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-black text-sm py-3.5 rounded-xl transition-all shadow-[0_4px_20px_rgba(220,38,38,0.3)] active:scale-[0.98] flex items-center justify-center gap-2 uppercase tracking-wider"
          >
            <Search size={16} />
            ቀጥል (SEARCH)
          </button>
        </div>

        {/* Repeat Last Button */}
        <button
          onClick={onRepeatLastGame}
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-sm shadow-xl border border-white/10 transition-all active:scale-[0.98] flex items-center justify-center gap-3 group"
        >
          <RotateCcw size={18} className="group-hover:rotate-180 transition-transform duration-500" />
          <span className="tracking-widest">ድጋሚ (REPEAT LAST)</span>
        </button>

        {/* Stats Cards */}
        <div className="space-y-4 pt-4">
          <div className="bg-white/5 rounded-2xl p-4 border border-white/5 hover:border-white/10 transition-colors">
            <div className="flex justify-between items-center mb-2">
              <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest">የ 1 ቀን ገቢ :</p>
              <button onClick={() => setShowPrivacy(!showPrivacy)} className="text-white/40 hover:text-white transition-colors">
                {showPrivacy ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className={cn(
              "font-mono text-2xl font-black text-right transition-all duration-300",
              showPrivacy ? "text-white blur-none" : "text-white/20 blur-sm"
            )}>
              {showPrivacy ? stats.totalSpent.toLocaleString() : '********'}
            </p>
          </div>

          <div className="bg-white/5 rounded-2xl p-4 border border-white/5 hover:border-white/10 transition-colors">
            <div className="flex justify-between items-center mb-2">
              <p className="text-red-400 text-[10px] font-bold uppercase tracking-widest">ተሪ ፖኬጅ መጠን :</p>
              <button onClick={() => setShowPrivacy(!showPrivacy)} className="text-white/40 hover:text-white transition-colors">
                {showPrivacy ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className={cn(
              "font-mono text-2xl font-black text-right transition-all duration-300",
              showPrivacy ? "text-green-400 blur-none" : "text-green-400/20 blur-sm"
            )}>
              {showPrivacy ? stats.totalProfit.toLocaleString() : '********'}
            </p>
          </div>
        </div>
      </div>

      {/* --- RIGHT MAIN CONTENT --- */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-[#0f0f10]">
        {/* Back Button */}
        <button
          onClick={onClose}
          className="absolute top-8 left-8 w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all z-10 group"
        >
          <ChevronLeft size={24} className="group-hover:-translate-x-1 transition-transform" />
        </button>

        <div className="pt-10 pb-6 text-center">
          <h1 className="text-6xl font-black text-red-500 tracking-tighter drop-shadow-[0_4px_12px_rgba(239,68,68,0.4)] uppercase mb-2">
            {user?.username?.toUpperCase() || 'USER'}
          </h1>
          <p className="text-white/40 text-xs font-black tracking-[0.5em] uppercase">ሙሉ የፖኬጅ መረጃ</p>
        </div>

        {/* Table Section */}
        <div className="flex-1 px-8 pb-8 flex flex-col overflow-hidden">
          <div className="bg-white/5 rounded-2xl border border-white/10 shadow-2xl flex-1 flex flex-col overflow-hidden backdrop-blur-sm">

            {/* Table Header */}
            <div className="grid grid-cols-8 gap-4 px-6 py-4 bg-white/5 border-b border-white/10 text-[10px] font-black text-white/60 uppercase tracking-wider items-center">
              <div>የካርታ ብዛት</div>
              <div>የካርታ ዋጋ</div>
              <div>የተሰበሰበው</div>
              <div>የአሸናፊ ብር</div>
              <div>የቤቱ ብር</div>
              <div className="text-indigo-400">ተሪ ፖኬጅ</div>
              <div className="flex items-center gap-2">
                ሰዓት
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value as any)}
                  className="bg-black/40 border border-white/10 rounded px-1 py-0.5 text-[9px] text-white outline-none focus:border-indigo-500"
                >
                  <option value="All">All</option>
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
              <div>ቀን</div>
            </div>

            {/* Table Body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="h-full flex flex-col items-center justify-center gap-4 text-white/20">
                  <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="font-bold text-sm tracking-widest">LOADING DATA...</span>
                </div>
              ) : paginatedLogs.length > 0 ? (
                <div className="divide-y divide-white/5">
                  {paginatedLogs.map((log, idx) => (
                    <div key={idx} className="grid grid-cols-8 gap-4 px-6 py-4 hover:bg-white/[0.02] transition-colors items-center text-xs font-bold">
                      <div className="text-white">{log.cardCount}</div>
                      <div className="text-white/60">{log.cardPrice.toLocaleString()}</div>
                      <div className="text-white">{log.collected.toLocaleString()}</div>
                      <div className="text-red-400">{log.winnerAmount.toLocaleString()}</div>
                      <div className="text-green-400">{log.houseAmount.toLocaleString()}</div>
                      <div className="text-indigo-400">{log.currentPackage.toLocaleString()}</div>
                      <div className="text-white/60 flex items-center gap-1.5">
                        <Clock size={10} />
                        {new Date(log.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="text-white/60 flex items-center gap-1.5">
                        <Calendar size={10} />
                        {new Date(log.date).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-white/10">
                  <LayoutGrid size={48} strokeWidth={1} />
                  <span className="font-black text-sm tracking-widest">NO RECORDS FOUND.</span>
                </div>
              )}
            </div>

            {/* Pagination Footer */}
            <div className="px-6 py-4 bg-white/5 border-t border-white/10 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-white/40">
              <div className="flex items-center gap-4">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => setRowsPerPage(Number(e.target.value))}
                  className="bg-black/40 border border-white/10 rounded px-2 py-1 text-white outline-none focus:border-indigo-500"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => prev - 1)}
                    className="p-1 hover:text-white disabled:opacity-20 transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-white">Page {currentPage} of {totalPages || 1}</span>
                  <button
                    disabled={currentPage === totalPages || totalPages === 0}
                    onClick={() => setCurrentPage(prev => prev + 1)}
                    className="p-1 hover:text-white disabled:opacity-20 transition-colors"
                  >
                    <ArrowRight size={16} />
                  </button>
                </div>
                <div className="w-px h-4 bg-white/10"></div>
                <span>Total Records: {filteredLogs.length}</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditPage;
