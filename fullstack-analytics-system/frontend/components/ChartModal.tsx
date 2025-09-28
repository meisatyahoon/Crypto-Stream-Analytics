import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ChartModalProps {
  data: any[];
  chartType: 'price' | 'rsi';
  onClose: () => void;
}

const ChartModal: React.FC<ChartModalProps> = ({ data, chartType, onClose }) => {
  const chartTitle = chartType === 'price' ? 'Price Chart' : 'RSI Chart';
  const chartColor = chartType === 'price' ? '#8884d8' : '#82ca9d';

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0, 0, 0, 0.8)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ position: 'relative', width: '90%', height: '90%', backgroundColor: '#2a2d32', padding: '20px', borderRadius: '10px' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '10px', right: '10px', background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }}>&times;</button>
        <h2 style={{ textAlign: 'center', color: chartColor }}>{chartTitle}</h2>
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#444" />
            <XAxis dataKey="name" stroke="#999" />
            <YAxis stroke="#999" />
            <Tooltip contentStyle={{ backgroundColor: '#333', border: '1px solid #555', borderRadius: '5px' }} labelStyle={{ color: '#fff' }} />
            <Legend />
            <Line type="monotone" dataKey={chartType} stroke={chartColor} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ChartModal;