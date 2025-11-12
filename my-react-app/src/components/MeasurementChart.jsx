import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';

export default function MeasurementChart({ data }) {
  const ticks = data.map((d) => d.timestamp);
  return (
    <div style={{ width: '100%', height: 320 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="timestamp"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(v) => new Date(v).toLocaleTimeString()}
          />
          {/* Left axis for weight (grams) */}
          <YAxis yAxisId="left" orientation="left" unit=" g" />
          {/* Right axis for env metrics */}
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} />
          <Tooltip labelFormatter={(v) => new Date(v).toLocaleString()} />
          <Legend />
          <Line yAxisId="left" type="monotone" dataKey="weight" name="Weight" stroke="#3b82f6" dot={false} />
          <Line yAxisId="right" type="monotone" dataKey="temperature" name="Temp (°C)" stroke="#f59e0b" dot={false} />
          <Line yAxisId="right" type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#10b981" dot={false} />
          {Array.from(new Set(data.map((d) => d.week))).map((w) => (
            <ReferenceLine key={w} x={ticks.find((t, idx) => data[idx].week === w)} stroke="#10b981" strokeDasharray="4 4" label={`W${w}`} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}


