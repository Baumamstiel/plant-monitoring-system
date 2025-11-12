#include "DHT.h"
#include "HX711.h"
#include "ESPSupabase.h"
#include <WiFi.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WebServer.h>

// #define SSID               "WLAN H"
// #define PASSWORD           "PtTw4574yXwQ"
#define SSID               "Flunkylan"
#define PASSWORD           "762918946648021891017"

// Supabase credentials
#define supabaseUrl       "https://nibqdfthhtldbzobbios.supabase.co/rest/v1/measurements"
#define supabaseKey       "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5pYnFkZnRoaHRsZGJ6b2JiaW9zIiwicm9sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAzMjU3MzQsImV4cCI6MjA3NTkwMTczNH0.WEfF6RHuDEgu0E3G386ienceBbnSGty4DNyuu8A8kH4"
#define tableName         "measurments"

// Replace with your actual plant 1 UUID from Supabase
#define PLANT_1_UUID "50a8567c-ca4a-4447-81ca-877c1a4635f3"

#define DHTPIN 27
#define DHTTYPE DHT21
#define SOIL_PIN 14
#define HX711_DATA 26
#define HX711_CLOCK 25

DHT dht(DHTPIN, DHTTYPE);
HX711 scale;
WebServer server(80);
volatile bool calibrateRequested = false;

unsigned long lastSendTime = 0;
const unsigned long sendInterval = 2000UL; // 10 minutes in ms

void handleCalibrate() {
  calibrateRequested = true;
  server.send(200, "text/plain", "Calibration started");
}

void calibrateScale() {
  Serial.println("Calibration requested via web!");
  Serial.println("Remove all weight from the scale and press ENTER in Serial Monitor...");
  while (Serial.available()) Serial.read();
  while (!Serial.available()) delay(10);
  while (Serial.available()) Serial.read();
  scale.tare();
  Serial.println("Scale tared.");

  Serial.println("Place a known weight on the scale and enter its value in grams, then press ENTER:");
  String input = "";
  while (input.length() == 0) {
    if (Serial.available()) {
      input = Serial.readStringUntil('\n');
      input.trim();
    }
    delay(10);
  }
  float knownWeight = input.toFloat();
  if (knownWeight <= 0) {
    Serial.println("Invalid weight entered. Calibration aborted.");
    return;
  }
  long reading = scale.get_value(10);
  float newScale = (float)reading / knownWeight;
  scale.set_scale(newScale);

  Serial.print("Calibration complete. New scale factor: ");
  Serial.println(newScale, 6);
  Serial.println("Update your code with this value for best results.");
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
  scale.set_scale(-35.194057);
  scale.set_offset(-93581);
  scale.set_gain(32);
  scale.tare();

  // --- Web server for calibration ---
  server.on("/calibrate", HTTP_POST, handleCalibrate);
  server.begin();
}

void loop()
{
  server.handleClient();
  if (calibrateRequested) {
    calibrateRequested = false;
    calibrateScale();
  }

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
