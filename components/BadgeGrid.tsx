import React from 'react';
import { BADGES } from '../constants';

interface BadgeGridProps {
  unlockedBadgeIds: string[];
}

const BadgeGrid: React.FC<BadgeGridProps> = ({ unlockedBadgeIds }) => {
  return (
    <div className="bg-[#131b2e] border border-white/5 rounded-3xl p-6 shadow-xl">
      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
        <span>🏆</span> Conquistas & Medalhas
      </h3>
      
      <div className="grid grid-cols-3 gap-4">
        {BADGES.map((badge) => {
          const isUnlocked = unlockedBadgeIds.includes(badge.id);
          
          return (
            <div 
              key={badge.id}
              className={`flex flex-col items-center p-3 rounded-2xl border transition-all duration-300 relative group ${
                isUnlocked 
                  ? 'bg-gradient-to-b from-white/10 to-transparent border-emerald-500/20 shadow-lg shadow-emerald-900/10' 
                  : 'bg-black/20 border-white/5 opacity-50 grayscale'
              }`}
            >
              <div className={`text-3xl mb-2 transition-transform duration-300 ${isUnlocked ? 'group-hover:scale-110 drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]' : ''}`}>
                {badge.icon}
              </div>
              <div className={`text-[10px] font-bold text-center leading-tight mb-1 ${isUnlocked ? 'text-white' : 'text-slate-500'}`}>
                {badge.name}
              </div>
              
              {/* Tooltip for Badge Description */}
              <div className="absolute opacity-0 group-hover:opacity-100 bottom-full mb-2 bg-black/90 text-white text-[10px] p-2 rounded-lg w-32 text-center pointer-events-none transition-opacity z-20 border border-white/10 backdrop-blur-md">
                {badge.description}
                {!isUnlocked && <div className="text-red-400 mt-1 font-bold">Bloqueado</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BadgeGrid;