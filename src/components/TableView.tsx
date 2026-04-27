import { TrackerData } from '../types';
import { theme } from '../theme';

export default function TableView({ data, categories }: { data: TrackerData[], categories: Record<string, string[]> }) {
  return (
    <div style={{ backgroundColor: theme.bgSecondary, borderRadius: '8px', padding: '10px' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', color: theme.textMain, textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: `2px solid ${theme.border}` }}>
            <th style={{ padding: '10px', position: 'sticky', top: 0, backgroundColor: theme.bgSecondary, zIndex: 1 }}>Date</th>
            {Object.keys(categories).map(cat => (
               <th key={cat} style={{ padding: '10px', position: 'sticky', top: 0, backgroundColor: theme.bgSecondary, zIndex: 1 }}>{cat}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index} style={{ borderBottom: `1px solid ${theme.border}` }}>
              <td style={{ padding: '10px', color: theme.textMuted }}>{row.date}</td>
              {Object.keys(categories).map(cat => (
                 <td key={cat} style={{ padding: '10px' }}>{row[cat] || 0}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}