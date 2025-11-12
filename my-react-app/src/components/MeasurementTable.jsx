export default function MeasurementTable({ rows }) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>Time</th>
          <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: 8 }}>Weight (g)</th>
          <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: 8 }}>Week</th>
          <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: 8 }}>Moisture</th>
          <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: 8 }}>Temp (°C)</th>
          <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: 8 }}>Humidity (%)</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td style={{ padding: 8 }}>{new Date(r.timestamp).toLocaleString()}</td>
            <td style={{ textAlign: 'right', padding: 8 }}>{r.weight?.toFixed?.(1) ?? ''}</td>
            <td style={{ textAlign: 'right', padding: 8 }}>{r.week ?? ''}</td>
            <td style={{ textAlign: 'right', padding: 8 }}>{r.moisture ?? ''}</td>
            <td style={{ textAlign: 'right', padding: 8 }}>{r.temperature ?? ''}</td>
            <td style={{ textAlign: 'right', padding: 8 }}>{r.humidity ?? ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}


