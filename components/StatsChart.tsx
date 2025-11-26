import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { FastSession } from '../types';

interface StatsChartProps {
  history: FastSession[];
}

const StatsChart: React.FC<StatsChartProps> = ({ history }) => {
  // Process history to get last 7 entries
  const data = history.slice(-7).map((session, index) => ({
    name: new Date(session.startTime).toLocaleDateString('pt-BR', { weekday: 'short' }),
    hours: session.actualDurationHours || 0,
    target: session.targetDurationHours,
    isSuccess: (session.actualDurationHours || 0) >= session.targetDurationHours
  }));

  if (data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-slate-500 bg-slate-800/30 rounded-xl border border-slate-800 border-dashed">
        Sem histórico ainda
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis 
            dataKey="name" 
            tick={{ fill: '#94a3b8', fontSize: 12 }} 
            axisLine={false}
            tickLine={false}
          />
          <Tooltip 
            cursor={{ fill: 'transparent' }}
            contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
          />
          <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.isSuccess ? '#10b981' : '#f59e0b'} 
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default StatsChart;
