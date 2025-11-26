import React from 'react';

interface CircularTimerProps {
  elapsedSeconds: number;
  totalSeconds: number;
  isActive: boolean;
  onToggle: () => void;
  onStop: () => void;
}

const CircularTimer: React.FC<CircularTimerProps> = ({ 
  elapsedSeconds, 
  totalSeconds, 
  isActive, 
  onToggle, 
  onStop 
}) => {
  const radius = 130; // Slightly larger
  const stroke = 10;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  
  // Prevent division by zero and cap progress at 100%
  const progress = Math.min(elapsedSeconds / Math.max(totalSeconds, 1), 1);
  const strokeDashoffset = circumference - progress * circumference;

  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  const formatTime = (h: number, m: number, s: number) => 
    `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

  const percentage = Math.floor(progress * 100);

  return (
    <div className="flex flex-col items-center justify-center relative z-10">
      <div className="relative group">
        {/* Glow Effect behind timer */}
        <div className={`absolute inset-0 rounded-full blur-3xl opacity-20 transition-all duration-1000 ${isActive ? 'bg-emerald-400' : 'bg-amber-400'}`}></div>

        <svg
          height={radius * 2}
          width={radius * 2}
          className="transform -rotate-90 relative z-10"
        >
          {/* Gradient Definition */}
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isActive ? "#10b981" : "#f59e0b"} />
              <stop offset="100%" stopColor={isActive ? "#34d399" : "#fbbf24"} />
            </linearGradient>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Background Ring */}
          <circle
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={stroke}
            fill="transparent"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Progress Ring */}
          <circle
            stroke="url(#gradient)"
            strokeWidth={stroke}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset, transition: 'stroke-dashoffset 0.5s linear' }}
            strokeLinecap="round"
            fill="transparent"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            filter="url(#glow)"
          />
        </svg>
        
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center w-full">
          <div className="text-5xl font-bold font-mono text-white tracking-tighter drop-shadow-lg">
            {formatTime(hours, minutes, seconds)}
          </div>
          <div className="text-sm font-medium text-slate-400 mt-2 uppercase tracking-widest">
            {isActive ? 'Em Jejum' : 'Pausado'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {percentage}% da Meta
          </div>
        </div>
      </div>

      <div className="flex gap-4 mt-10">
        {isActive && (
           <button
           onClick={onStop}
           className="bg-rose-500/10 text-rose-500 border border-rose-500/30 hover:bg-rose-500 hover:text-white px-8 py-4 rounded-2xl font-semibold transition-all active:scale-95 backdrop-blur-sm"
         >
           Encerrar
         </button>
        )}
       
        <button
          onClick={onToggle}
          className={`${
            isActive 
              ? 'bg-slate-800/80 border border-slate-700 hover:bg-slate-700' 
              : 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:shadow-emerald-500/30 shadow-lg border border-emerald-500/20'
          } text-white px-10 py-4 rounded-2xl font-bold transition-all active:scale-95 flex items-center gap-2 backdrop-blur-sm`}
        >
          {isActive ? 'Pausar' : 'Continuar'}
        </button>
      </div>
    </div>
  );
};

export default CircularTimer;