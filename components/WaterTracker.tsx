import React from 'react';
import { Droplet, Plus, Minus, Info, Bell, BellOff } from 'lucide-react';

interface WaterTrackerProps {
  currentAmount: number;
  dailyGoal: number;
  isFasting: boolean;
  nextReminderTime: string | null;
  notificationsEnabled: boolean;
  onAdd: (amount: number) => void;
  onRemove: (amount: number) => void;
  onRequestPermission: () => void;
}

const WaterTracker: React.FC<WaterTrackerProps> = ({ 
  currentAmount, 
  dailyGoal, 
  isFasting, 
  nextReminderTime,
  notificationsEnabled,
  onAdd, 
  onRemove,
  onRequestPermission
}) => {
  const percentage = Math.min(100, (currentAmount / dailyGoal) * 100);

  return (
    <div className="bg-[#131b2e] border border-blue-500/20 rounded-3xl p-6 shadow-lg relative overflow-hidden mt-4 transition-all hover:border-blue-500/30">
      {/* Background Liquid Animation effect */}
      <div 
        className="absolute bottom-0 left-0 w-full bg-blue-500/10 transition-all duration-700 ease-in-out"
        style={{ height: `${percentage}%` }}
      ></div>
      
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center text-blue-400 border border-blue-500/30">
              <Droplet className={`w-6 h-6 ${percentage >= 100 ? 'fill-blue-400' : ''}`} />
            </div>
            {!notificationsEnabled && isFasting && (
              <button 
                onClick={onRequestPermission}
                className="absolute -top-2 -right-2 bg-slate-800 text-slate-400 rounded-full p-1 border border-slate-700 hover:text-white"
                title="Ativar lembretes"
              >
                <BellOff className="w-3 h-3" />
              </button>
            )}
          </div>
          
          <div>
            <h3 className="font-bold text-white flex items-center gap-2">
              Hidratação
              {nextReminderTime && percentage < 100 && (
                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-500/20 flex items-center gap-1">
                  <Bell className="w-3 h-3" /> {nextReminderTime}
                </span>
              )}
            </h3>
            <div className="flex items-end gap-1">
              <span className="text-2xl font-bold text-blue-400">{currentAmount}</span>
              <span className="text-xs text-slate-400 mb-1.5 font-medium">/ {dailyGoal}ml</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => onRemove(250)}
            disabled={currentAmount <= 0}
            className="w-10 h-10 rounded-xl bg-slate-800 border border-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-colors disabled:opacity-30 active:scale-95"
          >
            <Minus className="w-5 h-5" />
          </button>
          <button 
            onClick={() => onAdd(250)}
            className="w-12 h-12 rounded-xl bg-blue-600 hover:bg-blue-500 border border-blue-400/50 flex items-center justify-center text-white shadow-lg shadow-blue-900/40 transition-all active:scale-95"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </div>
      
      {/* Smart Recommendation Tip */}
      {isFasting && percentage < 100 && (
        <div className="mt-4 flex gap-2 items-start relative z-10 bg-blue-500/10 p-3 rounded-xl border border-blue-500/20">
          <Info className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
          <p className="text-xs text-blue-200 leading-relaxed">
            <span className="font-bold text-blue-300">Dica:</span> Beba água regularmente para manter a autofagia eficiente e reduzir a fome.
          </p>
        </div>
      )}
      
      {/* Progress Bar */}
      <div className="w-full bg-slate-800 h-1.5 rounded-full mt-4 overflow-hidden relative z-10">
        <div 
          className="h-full bg-blue-500 rounded-full transition-all duration-500 shadow-[0_0_10px_#3b82f6]"
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
};

export default WaterTracker;