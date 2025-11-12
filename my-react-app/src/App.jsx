import { useEffect, useMemo, useState } from 'react';
import Auth from './Auth';
import { supabase } from './supabaseClient';
import PlantSelector from './components/PlantSelector';
import MeasurementChart from './components/MeasurementChart';
import MeasurementTable from './components/MeasurementTable';
import SensorConfig from './components/SensorConfig';
import PumpControl from './components/PumpControl';
import AddPlant from './components/AddPlant';

export default function App() {
  const [plantId, setPlantId] = useState('');
  const [plantOptions, setPlantOptions] = useState([]);
  const [rows, setRows] = useState([]);

  // Load plants list
  useEffect(() => {
    let isMounted = true;
    async function loadPlants() {
      const { data: sessionData } = await supabase.auth.getUser();
      const user = sessionData.user;
      if (!user) return;
      const { data, error } = await supabase
        .from('plants')
        .select('id,name')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false });
      if (!isMounted) return;
      if (!error && data) {
        setPlantOptions(data.map((p) => p.id));
        if (!plantId && data.length > 0) setPlantId(data[0].id);
      }
    }
    loadPlants();
    return () => { isMounted = false; };
  }, []);

  // Load and subscribe measurements for the selected plant
  useEffect(() => {
    if (!plantId) return;
    let isMounted = true;
    async function load() {
      const { data, error } = await supabase
        .from('measurements')
        .select('id, plant_id, timestamp, weight, week, moisture, temperature, humidity')
        .eq('plant_id', plantId)
        .order('timestamp', { ascending: false })
        .limit(200);
      if (!isMounted) return;
      if (!error && data) {
        const list = data.map((r) => ({
          id: r.id,
          weight: r.weight,
          week: r.week,
          moisture: r.moisture,
          temperature: r.temperature,
          humidity: r.humidity,
          timestamp: typeof r.timestamp === 'string' || r.timestamp instanceof Date
            ? new Date(r.timestamp).getTime()
            : r.timestamp,
        }));
        setRows(list);
      }
    }
    load();

    const channel = supabase
      .channel('realtime:public:measurements')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'measurements', filter: `plant_id=eq.${plantId}` }, (payload) => {
        const r = payload.new;
        const ts = typeof r.timestamp === 'string' || r.timestamp instanceof Date
          ? new Date(r.timestamp).getTime()
          : r.timestamp;
        setRows((prev) => [{ id: r.id, weight: r.weight, week: r.week, moisture: r.moisture, temperature: r.temperature, humidity: r.humidity, timestamp: ts }, ...prev].slice(0, 200));
      })
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [plantId]);

  const chartData = useMemo(() => [...rows].reverse(), [rows]);

  return (
    <Auth>
      <div style={{ maxWidth: 960, margin: '0 auto', padding: 16 }}>
        <h1>Plant Monitor</h1>
        <PlantSelector value={plantId} onChange={setPlantId} options={plantOptions} />
        <AddPlant onCreated={() => {
          // reload plants list after creating one
          (async () => {
            const { data: sessionData } = await supabase.auth.getUser();
            const user = sessionData.user;
            const { data } = await supabase
              .from('plants')
              .select('id,name')
              .eq('owner_id', user.id)
              .order('created_at', { ascending: false });
            if (data) {
              setPlantOptions(data.map((p) => p.id));
              setPlantId((prev) => prev || (data[0]?.id ?? ''));
            }
          })();
        }} />
        <MeasurementChart data={chartData} />
        <div style={{ marginTop: 16 }}>
          <MeasurementTable rows={rows} />
      </div>
        <SensorConfig plantId={plantId} />
        <PumpControl plantId={plantId} />
        <button
          style={{marginTop: 24, padding: '12px 24px', fontSize: 16, background: '#1976d2', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer'}}
          onClick={async () => {
            try {
              const esp32Ip = import.meta.env.VITE_ESP32_IP || '192.168.1.100';
              const esp32Url = `http://${esp32Ip}/calibrate`;
              const resp = await fetch(esp32Url, { method: 'POST' });
              if (resp.ok) {
                alert('Calibration started! Follow instructions on the ESP32 serial monitor.');
              } else {
                alert('Failed to start calibration. ESP32 not reachable or error occurred.');
              }
            } catch (e) {
              alert('Failed to connect to ESP32 for calibration.');
            }
          }}
        >
          Calibrate Scale
        </button>
      </div>
    </Auth>
  );
}
