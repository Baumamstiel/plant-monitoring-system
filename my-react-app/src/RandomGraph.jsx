import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// Generate random data
function generateRandomData(numPoints = 10) {
  return Array.from({ length: numPoints }, (_, i) => ({
    name: `P${i + 1}`,
    value: Math.floor(Math.random() * 100),
  }));
}

const data = generateRandomData(12);

export default function RandomGraph() {
  return (
    <div style={{ width: '100%', height: 300 }}>
      <h2>Random Data Graph</h2>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="value" stroke="#8884d8" activeDot={{ r: 8 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
