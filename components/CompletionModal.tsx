import React from 'react';
import { X, Trophy, Flame, Zap, Share2 } from 'lucide-react';
import { FastResult } from '../types';

interface CompletionModalProps {
  result: FastResult;
  onClose: () => void;
}

const CompletionModal: React.FC<CompletionModalProps> = ({ result, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      ></div>

      {/* Modal Card */}
      <div className="bg-[#0f1420] border border-white/10 w-full max-w-sm rounded-[2.5rem] p-8 relative shadow-2xl animate-fade-in transform scale-100 overflow-hidden">
        
        {/* Confetti/Glow Background */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-emerald-500/20 rounded-full blur-[60px] pointer-events-none"></div>
        
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors z-20"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-full flex items-center justify-center text-4xl shadow-lg shadow-emerald-500/30 mb-6 animate-bounce">
            🎉
          </div>

          <h2 className="text-3xl font-black text-white mb-1 tracking-tight">Jejum Concluído!</h2>
          <p className="text-emerald-400 font-bold uppercase tracking-widest text-xs mb-8">Você é imparável</p>

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-4 w-full mb-8">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-white mb-1">{result.duration.toFixed(1)}h</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wide font-bold">Tempo Total</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center">
              <span className="text-3xl font-bold text-amber-400 mb-1 flex items-center gap-1">
                +{result.xpEarned} <Zap className="w-4 h-4 fill-amber-400" />
              </span>
              <span className="text-[10px] text-slate-400 uppercase tracking-wide font-bold">XP Ganho</span>
            </div>
          </div>

          {/* New Badges Section */}
          {result.newBadges.length > 0 && (
            <div className="w-full bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 mb-6">
              <div className="flex items-center justify-center gap-2 text-emerald-300 font-bold text-sm mb-3">
                <Trophy className="w-4 h-4" /> Novas Conquistas!
              </div>
              <div className="flex justify-center gap-4">
                {result.newBadges.map(badgeId => (
                  <div key={badgeId} className="w-12 h-12 bg-black/20 rounded-full flex items-center justify-center text-2xl border border-emerald-500/30 shadow-sm" title={badgeId}>
                     🏅
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold text-lg shadow-lg shadow-emerald-900/40 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            Continuar
          </button>
        </div>
      </div>
    </div>
  );
};

export default CompletionModal;