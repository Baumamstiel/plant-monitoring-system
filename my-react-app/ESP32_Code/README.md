# ESP32 Configuration Guide

This folder contains the ESP32 code for the plant monitoring system.

## Files

- `test.cpp` - Main ESP32 code with web calibration endpoint
- `plant_scale_esp32.cpp` - Alternative ESP32 implementation

## Setup Instructions

### 1. Configure WiFi and Supabase Credentials

Before uploading to your ESP32, you need to configure the credentials in the code:

1. Open the root folder's `.env` file (or create one from `.env.example`)
2. Copy the values from `.env` to your ESP32 code:

```cpp
// In test.cpp or plant_scale_esp32.cpp, replace:
#define SSID               "YOUR_WIFI_SSID"          // <- Copy from .env: ESP32_SSID_1 or ESP32_SSID_2
#define PASSWORD           "YOUR_WIFI_PASSWORD"      // <- Copy from .env: ESP32_PASSWORD_1 or ESP32_PASSWORD_2
#define supabaseUrl        "YOUR_SUPABASE_URL/rest/v1/measurements"  // <- Copy from .env: VITE_SUPABASE_URL + /rest/v1/measurements
#define supabaseKey        "YOUR_SUPABASE_ANON_KEY"  // <- Copy from .env: VITE_SUPABASE_ANON_KEY
#define PLANT_1_UUID       "YOUR_PLANT_UUID"         // <- Copy from .env: PLANT_1_UUID
```

### 2. Hardware Connections

- **DHT21 Temperature/Humidity Sensor:** GPIO 27
- **Soil Moisture Sensor:** GPIO 14 (analog)
- **HX711 Load Cell Amplifier:**
  - DATA: GPIO 26
  - CLOCK: GPIO 25

### 3. Upload to ESP32

1. Open Arduino IDE or PlatformIO
2. Install required libraries:
   - DHT sensor library
   - HX711 Arduino Library
   - ArduinoJson
   - ESP32 WebServer (included with ESP32 core)
3. Select your ESP32 board and COM port
4. Upload the code

### 4. Find ESP32 IP Address

After uploading, open the Serial Monitor (115200 baud):
- The ESP32 will print its IP address after connecting to WiFi
- Copy this IP address to the `.env` file as `ESP32_IP`
- Also update it in `my-react-app/.env` as `VITE_ESP32_IP`

### 5. Calibrate the Scale

From the React web app, click the "Calibrate Scale" button and follow the instructions in the Serial Monitor.

## Troubleshooting

### WiFi Connection Issues
- Double-check SSID and password
- Make sure your WiFi network is 2.4 GHz (ESP32 doesn't support 5 GHz)
- Check if the ESP32 is within range of your router

### Supabase Connection Issues (HTTP 401)
- Verify that RLS policies allow inserts from the public role
- Check that your Supabase anon key is correct
- See main README for RLS policy setup

### Sensor Reading Errors
- Check all wiring connections
- Make sure sensors are powered correctly
- For HX711: recalibrate using the web interface

## Security Note

⚠️ **Never commit your WiFi passwords or Supabase keys to GitHub!**
- All credentials should be stored in `.env` files
- `.env` files are ignored by git (see `.gitignore`)
- Only commit `.env.example` with placeholder values
