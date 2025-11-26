import React, { useState } from 'react';
import { getFastingAdvice } from '../services/geminiService';
import { Brain, Sparkles, Loader2 } from 'lucide-react';

interface GeminiCoachProps {
  currentHours: number;
  userLevelName: string;
}

const GeminiCoach: React.FC<GeminiCoachProps> = ({ currentHours, userLevelName }) => {
  const [advice, setAdvice] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [selectedFeeling, setSelectedFeeling] = useState<string>('Normal');

  const feelings = ['💪 Energizado', '😐 Normal', '😫 Com fome', '🤢 Enjoado', '😴 Cansado'];

  const handleGetAdvice = async () => {
    setLoading(true);
    const result = await getFastingAdvice(currentHours, selectedFeeling, userLevelName);
    setAdvice(result);
    setLoading(false);
  };

  return (
    <div className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1420] border border-white/5 rounded-[2rem] p-6 shadow-xl relative overflow-hidden mt-6">
      {/* Decorative background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

      <div className="flex items-center gap-3 mb-5 relative z-10">
        <div className="p-2.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
          <Brain className="w-6 h-6 text-indigo-400" />
        </div>
        <div>
           <h3 className="text-lg font-bold text-white leading-none">Smart Coach AI</h3>
           <p className="text-xs text-indigo-400/80 mt-1">Inteligência focada no seu corpo</p>
        </div>
      </div>

      {!advice ? (
        <div className="relative z-10">
          <p className="text-slate-300 mb-4 text-sm font-medium">
            Como você está se sentindo agora com <span className="text-white font-bold">{currentHours.toFixed(1)}h</span> de jejum?
          </p>
          
          <div className="flex flex-wrap gap-2 mb-6">
            {feelings.map(feel => (
              <button
                key={feel}
                onClick={() => setSelectedFeeling(feel)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                  selectedFeeling === feel 
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20' 
                    : 'bg-white/5 text-slate-400 border-transparent hover:bg-white/10'
                }`}
              >
                {feel}
              </button>
            ))}
          </div>

          <button
            onClick={handleGetAdvice}
            disabled={loading}
            className="w-full bg-white/5 hover:bg-white/10 text-indigo-300 border border-indigo-500/30 py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-indigo-500/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            {loading ? <Loader2 className="w-5 h-5 animate-spin relative z-10" /> : <Sparkles className="w-5 h-5 relative z-10" />}
            <span className="relative z-10">{loading ? 'Analisando metabolismo...' : 'Gerar Motivação Personalizada'}</span>
          </button>
        </div>
      ) : (
        <div className="animate-fade-in relative z-10">
          <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/5 p-6 rounded-2xl border border-indigo-500/20 mb-4 shadow-inner">
            <p className="text-indigo-200 italic text-lg leading-relaxed font-medium">"{advice}"</p>
          </div>
          <button
            onClick={() => setAdvice("")}
            className="text-xs font-bold text-slate-500 hover:text-white uppercase tracking-widest w-full text-center py-2 transition-colors"
          >
            Nova consulta
          </button>
        </div>
      )}
    </div>
  );
};

export default GeminiCoach;