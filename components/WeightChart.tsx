import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

interface WeightEntry {
  date: string;
  weight: number;
}

interface WeightChartProps {
  data: WeightEntry[];
}

const WeightChart: React.FC<WeightChartProps> = ({ data }) => {
  if (!data || data.length < 2) {
    return (
      <div className="h-48 flex flex-col items-center justify-center text-slate-500 bg-slate-800/30 rounded-3xl border border-slate-800 border-dashed p-6 text-center">
        <p className="text-sm">Registre pelo menos 2 pesagens para ver seu gráfico de evolução.</p>
      </div>
    );
  }

  // Format Data for Chart
  const formattedData = data.map(entry => ({
    ...entry,
    displayDate: new Date(entry.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  }));

  return (
    <div className="h-64 w-full bg-[#131b2e] border border-white/5 rounded-3xl p-4 shadow-lg">
      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 ml-2">Evolução de Peso</h3>
      <ResponsiveContainer width="100%" height="85%">
        <LineChart data={formattedData} margin={{ top: 5, right: 20, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.3} />
          <XAxis 
            dataKey="displayDate" 
            tick={{ fill: '#64748b', fontSize: 10 }} 
            axisLine={false}
            tickLine={false}
            dy={10}
          />
          <YAxis 
            domain={['dataMin - 1', 'dataMax + 1']} 
            tick={{ fill: '#64748b', fontSize: 10 }} 
            axisLine={false}
            tickLine={false}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }}
            itemStyle={{ color: '#10b981' }}
            labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
            formatter={(value) => [`${value} kg`, 'Peso']}
          />
          <Line 
            type="monotone" 
            dataKey="weight" 
            stroke="#10b981" 
            strokeWidth={3}
            dot={{ r: 4, fill: '#10b981', strokeWidth: 0 }}
            activeDot={{ r: 6, fill: '#34d399' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default WeightChart;