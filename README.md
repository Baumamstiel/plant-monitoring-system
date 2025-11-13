d# 🌱 Plant Monitoring System

A full-stack IoT plant monitoring system with ESP32 sensors, Supabase backend, and React dashboard.

## 📋 Features

- **Real-time sensor monitoring**: Weight (HX711), soil moisture, temperature, and humidity (DHT21)
- **Web dashboard**: React app with live charts and data tables
- **Remote calibration**: Calibrate the weight scale via web interface
- **Pump control**: Automated watering based on sensor thresholds
- **Database**: Supabase PostgreSQL with real-time subscriptions
- **Authentication**: Supabase Auth for multi-user support

## 🏗️ Project Structure

```
.
├── my-react-app/          # React frontend (Vite + React 19)
│   ├── src/
│   │   ├── App.jsx        # Main app with plant selector & charts
│   │   ├── Auth.jsx       # Authentication wrapper
│   │   └── components/    # UI components
│   └── package.json
├── ESP32_Code/            # ESP32 Arduino sketches
│   ├── test.cpp           # Main sensor + Supabase integration
│   └── plant_scale_esp32.cpp  # Alternative implementation
├── db/
│   └── schema.sql         # Database schema
└── README.md
```

## 🚀 Setup

### Prerequisites

- Node.js 18+ and npm
- Arduino IDE or PlatformIO (for ESP32)
- Supabase account
- ESP32 dev board
- Sensors: HX711 load cell, DHT21, soil moisture sensor

### 1. Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the SQL from `db/schema.sql` in the Supabase SQL Editor
3. Copy your project URL and anon key

### 2. Frontend Setup

```bash
cd my-react-app
npm install
```

Create `.env` in `my-react-app/`:
```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Run the app:
```bash
npm run dev
```

### 3. ESP32 Setup

1. Open `ESP32_Code/test.cpp` in Arduino IDE
2. Install required libraries:
   - DHT sensor library
   - HX711 library
   - ArduinoJson
   - ESP32 WebServer (built-in)
3. Update credentials:
   ```cpp
   #define SSID "your-wifi-ssid"
   #define PASSWORD "your-wifi-password"
   #define supabaseUrl "https://your-project.supabase.co/rest/v1/measurements"
   #define supabaseKey "your-anon-key"
   #define PLANT_1_UUID "your-plant-uuid"
   ```
4. Connect sensors:
   - DHT21 → Pin 27
   - Soil Moisture → Pin 14 (analog)
   - HX711 Data → Pin 26
   - HX711 Clock → Pin 25
5. Upload to ESP32

### 4. Update ESP32 IP in React App

After uploading, check the Serial Monitor for the ESP32's IP address, then update `src/App.jsx`:
```javascript
const esp32Url = 'http://192.168.1.XXX/calibrate'; // Replace XXX
```

## 📊 Database Schema

See `db/schema.sql` for the complete schema. Main tables:

- **plants**: Plant metadata and ownership
- **measurements**: Time-series sensor data
- **pump_commands**: Watering commands
- **sensor_config**: Calibration and threshold settings

## 🔧 Calibration

1. Click "Calibrate Scale" in the web dashboard
2. Follow prompts in ESP32 Serial Monitor:
   - Remove all weight → press ENTER
   - Place known weight → enter value in grams → press ENTER
3. Update `scale.set_scale()` in `test.cpp` with the new value

## 🔐 Security Notes

- **Never commit** `.env` files or API keys to Git
- Use Row Level Security (RLS) policies in Supabase for production
- Consider using service_role key only server-side
- Update WiFi credentials and Supabase keys before deployment

## 🛠️ Troubleshooting

### HX711 Scale Issues
- Check wiring (E+, E-, A+, A-)
- Ensure stable power supply (5V)
- Increase averaging: `scale.get_units(10)` or higher
- Recalibrate using the web interface

### Supabase 401 Error
- Check RLS policies allow INSERT from public role
- Verify anon key is correct
- Ensure plant_id UUID exists in plants table

### ESP32 Not Connecting
- Verify WiFi credentials
- Check Serial Monitor for IP address
- Ensure ESP32 is on same network as your computer
- Update CORS settings if needed

## 📦 Export Database

To export your Supabase database:

```bash
# Install PostgreSQL tools
brew install libpq
export PATH="/opt/homebrew/opt/libpq/bin:$PATH"

# Get connection string from Supabase Settings → Database
export DATABASE_URL='postgresql://postgres:[password]@[host]:5432/postgres'

# Export schema
pg_dump --schema-only --no-owner --dbname="$DATABASE_URL" > db/schema.sql

# Export data (optional)
pg_dump --data-only --column-inserts --dbname="$DATABASE_URL" > db/data.sql
```

## 🤝 Contributing

Feel free to open issues or submit pull requests!

## 📄 License

MIT License - feel free to use for personal or commercial projects.

## 🙏 Acknowledgments

- Supabase for the awesome backend platform
- ESP32 community for libraries and documentation
- React and Vite teams for the frontend tools
