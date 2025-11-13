#include "DHT.h"
#include "HX711.h"
#include "ESPSupabase.h"
#include <WiFi.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WebServer.h>

// WiFi Credentials - Configure these from your .env file
// See /.env.example for setup instructions
#define SSID               "YOUR_WIFI_SSID"
#define PASSWORD           "YOUR_WIFI_PASSWORD"

// Supabase credentials - Get these from your .env file
#define supabaseUrl       "YOUR_SUPABASE_URL/rest/v1/measurements"
#define supabaseKey       "YOUR_SUPABASE_ANON_KEY"
#define tableName         "measurements"

// Replace with your actual plant UUID from Supabase (see .env file)
#define PLANT_1_UUID "YOUR_PLANT_UUID"

#define DHTPIN 27
#define DHTTYPE DHT21
#define SOIL_PIN 14
#define HX711_DATA 26
#define HX711_CLOCK 25

DHT dht(DHTPIN, DHTTYPE);
HX711 scale;
WebServer server(80);

unsigned long lastSendTime = 0;
const unsigned long sendInterval = 2000UL; // 10 minutes in ms

// Calibration state management
enum CalibrationState {
  IDLE,
  WAITING_FOR_TARE,
  TARED,
  WAITING_FOR_WEIGHT,
  COMPLETED
};

CalibrationState calibrationState = IDLE;
float calibrationFactor = -35.194057; // Current factor
long calibrationOffset = -93581;      // Current offset

// Get current weight reading (raw)
void handleGetWeight() {
  if (!scale.is_ready()) {
    server.send(503, "application/json", "{\"error\":\"Scale not ready\"}");
    return;
  }
  
  float weight = scale.get_units(5);
  long rawValue = scale.get_value(5);
  
  StaticJsonDocument<128> doc;
  doc["weight"] = weight;
  doc["raw"] = rawValue;
  doc["state"] = calibrationState;
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

// Start calibration - Step 1: Tare
void handleCalibrationStart() {
  calibrationState = WAITING_FOR_TARE;
  server.send(200, "application/json", "{\"status\":\"ready_for_tare\",\"message\":\"Remove all weight and confirm\"}");
}

// Step 2: Confirm tare
void handleCalibrationTare() {
  if (calibrationState != WAITING_FOR_TARE) {
    server.send(400, "application/json", "{\"error\":\"Calibration not started\"}");
    return;
  }
  
  scale.tare();
  calibrationState = TARED;
  server.send(200, "application/json", "{\"status\":\"tared\",\"message\":\"Place known weight\"}");
}

// Step 3: Set known weight and calculate
void handleCalibrationSetWeight() {
  if (calibrationState != TARED) {
    server.send(400, "application/json", "{\"error\":\"Must tare first\"}");
    return;
  }
  
  if (!server.hasArg("weight")) {
    server.send(400, "application/json", "{\"error\":\"Missing weight parameter\"}");
    return;
  }
  
  float knownWeight = server.arg("weight").toFloat();
  if (knownWeight <= 0) {
    server.send(400, "application/json", "{\"error\":\"Invalid weight value\"}");
    return;
  }
  
  long reading = scale.get_value(10);
  float newFactor = (float)reading / knownWeight;
  scale.set_scale(newFactor);
  
  calibrationFactor = newFactor;
  calibrationState = COMPLETED;
  
  StaticJsonDocument<128> doc;
  doc["status"] = "completed";
  doc["scale_factor"] = newFactor;
  doc["message"] = "Calibration complete! Update your code with this value.";
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

// Get calibration status
void handleCalibrationStatus() {
  StaticJsonDocument<128> doc;
  doc["state"] = calibrationState;
  doc["current_factor"] = calibrationFactor;
  doc["current_offset"] = calibrationOffset;
  
  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

void setup()
{
  Serial.begin(115200);

  // Connect to Wi-Fi
  WiFi.begin(SSID, PASSWORD);
  Serial.print("Connecting to WiFi...");
  while (WiFi.status() != WL_CONNECTED)
  {
    delay(1000);
    Serial.print(".");
  }
  Serial.println("\nConnected to WiFi\n");

  dht.begin();
  scale.begin(HX711_DATA, HX711_CLOCK, true);
  // Calibration values (adjust as needed)
  scale.set_scale(calibrationFactor);
  scale.set_offset(calibrationOffset);
  scale.set_gain(32);
  scale.tare();

  // --- Web server endpoints ---
  server.on("/calibrate/start", HTTP_POST, handleCalibrationStart);
  server.on("/calibrate/tare", HTTP_POST, handleCalibrationTare);
  server.on("/calibrate/set-weight", HTTP_POST, handleCalibrationSetWeight);
  server.on("/calibrate/status", HTTP_GET, handleCalibrationStatus);
  server.on("/weight", HTTP_GET, handleGetWeight);
  
  server.begin();
  
  Serial.print("ESP32 IP: ");
  Serial.println(WiFi.localIP());
}

void loop()
{
  server.handleClient();

  unsigned long now = millis();
  if (now - lastSendTime > sendInterval) {
    lastSendTime = now;
    StaticJsonDocument<256> jsonDoc;

    // Read soil sensor
    int soilValue = analogRead(SOIL_PIN);
    if (soilValue < 0 || soilValue > 4095) {
        Serial.println("Soil sensor read error");
        return;
    }

    // DHT21 readings
    float humidity = dht.readHumidity();
    float temperature = dht.readTemperature();
    if (isnan(humidity) || isnan(temperature)) {
        Serial.println("DHT21 read error");
        return;
    }

    // HX711 weight
    float weightVal = -1.0;
    if (scale.is_ready()) {
        weightVal = scale.get_units(10); // average of 5 readings
    }
    if (weightVal < 0) weightVal = 0; // Ensure weight is >= 0

    // Format JSON to match Supabase DB schema
    jsonDoc["plant_id"] = PLANT_1_UUID;
    jsonDoc["weight"] = weightVal;
    jsonDoc["moisture"] = soilValue;
    jsonDoc["temperature"] = temperature;
    jsonDoc["humidity"] = humidity;
    jsonDoc["week"] = 1; // Set actual week if available

    String jsonString;
    serializeJson(jsonDoc, jsonString);

    sendData(jsonString);
  }
}

void sendData(String jsonString)
{
  if (WiFi.status() != WL_CONNECTED)
  {
    Serial.println("WiFi not connected. Attempting to reconnect...");
    while (!WiFi.reconnect())
    {
      Serial.println("Reconnecting to WiFi...");
      delay(500);
    }
    Serial.println("WiFi reconnected.");
  }

  HTTPClient http;
  http.begin(supabaseUrl); // POST to measurements table
  http.addHeader("Content-Type", "application/json");
  http.addHeader("apikey", supabaseKey);
  http.addHeader("Authorization", "Bearer " + String(supabaseKey));
  http.addHeader("Prefer", "return=representation");

  int httpResponseCode = http.POST(jsonString);
  if (httpResponseCode > 0)
  {
    Serial.println("Transmitting:");
    String response = http.getString();
    Serial.println("HTTP Response code: " + String(httpResponseCode));
    Serial.println("Response: " + response);
  }
  else
  {
    Serial.println("Error in HTTP request");
    Serial.println("HTTP Response code: " + String(httpResponseCode));
    String response = http.getString();
    Serial.println("Response: " + response);
  }
  http.end();
}
