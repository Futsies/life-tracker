import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrackerData } from '../types';
import { theme } from '../theme';

export default function ChartView({ 
  data, 
  categories, 
  categoryColors
}: { 
  data: TrackerData[], 
  categories: Record<string, string[]>,
  categoryColors: Record<string, string>
}) {
  const masterStats = Object.keys(categories);

  return (
    <div style={{ backgroundColor: theme.bgSecondary, padding: '20px', borderRadius: '8px', height: '100%' }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.border} />
          <XAxis dataKey="date" stroke={theme.textMuted} />
          <YAxis stroke={theme.textMuted} />
          <Tooltip contentStyle={{ backgroundColor: theme.bgTertiary, border: `1px solid ${theme.border}`, borderRadius: '4px', color: theme.textMain }} />
          <Legend />
          {masterStats.map((stat) => (
            <Line 
              key={stat} 
              type="monotone" 
              dataKey={stat}
              stroke={categoryColors[stat] || theme.accent} 
              strokeWidth={2}
              activeDot={{ r: 8 }} 
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}