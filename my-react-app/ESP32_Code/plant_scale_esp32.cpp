#include "DHT.h"
#include "HX711.h"
#include "ESPSupabase.h"
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

#define DHTPIN 27
#define DHTTYPE DHT21
#define SOIL_PIN 14
#define HX711_DATA 26
#define HX711_CLOCK 25
Supabase db;
DHT dht(DHTPIN, DHTTYPE);
HX711 scale;

// WiFi Credentials - Configure these from your .env file
const char *ssid = "YOUR_WIFI_SSID";
const char *psswd = "YOUR_WIFI_PASSWORD";

// Use a string literal for ID, not a char
const char* ID = "1";

// Supabase REST endpoint and key (replace with your project values from .env)
const char* SUPABASE_URL = "YOUR_SUPABASE_URL/rest/v1/measurements";
const char* SUPABASE_KEY = "YOUR_SUPABASE_ANON_KEY";

void sendToSupabase(const char* scale_id, float humidity, float temperature, int soil, float weight) {
  WiFiClientSecure client;
  client.setInsecure(); // skip certificate validation; consider providing root CA for production
  HTTPClient https;

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Not connected to WiFi, cannot send to Supabase");
    return;
  }

  String payload = "{";
  payload += "\"scale_id\":\"" + String(scale_id) + "\",";
  payload += "\"humidity\":" + String(humidity, 2) + ",";
  payload += "\"temperature\":" + String(temperature, 2) + ",";
  payload += "\"soil_value\":" + String(soil) + ",";
  payload += "\"weight_g\":" + String(weight, 2);
  payload += "}";

  if (https.begin(client, SUPABASE_URL)) {
    https.addHeader("Content-Type", "application/json");
    https.addHeader("apikey", SUPABASE_KEY);
    https.addHeader("Authorization", String("Bearer ") + SUPABASE_KEY);

    int httpCode = https.POST(payload);
    if (httpCode > 0) {
      Serial.print("Supabase response code: ");
      Serial.println(httpCode);
      String resp = https.getString();
      Serial.print("Supabase response: ");
      Serial.println(resp);
    } else {
      Serial.print("Failed to send to Supabase, error: ");
      Serial.println(https.errorToString(httpCode));
    }
    https.end();
  } else {
    Serial.println("Unable to begin HTTPS connection");
  }
}

void setup() {
  
  Serial.begin(115200);
  Serial.println("Initializing sensors...");
  // Configure Supabase URL and Key from your .env file
  db.begin("YOUR_SUPABASE_URL", "YOUR_SUPABASE_ANON_KEY");

  dht.begin();
  scale.begin(HX711_DATA, HX711_CLOCK, true);

  // Calibration values (adjust as needed)
  scale.set_scale(105.902321);
  scale.set_offset(-470204);

  Serial.println("Setup complete.");
}

void loop() {
  static unsigned long lastRead = 0;
  const unsigned long interval = 2000; // 2 seconds

  if (millis() - lastRead >= interval) {
    lastRead = millis();

    // Soil moisture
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
      float weight = scale.get_units(5); // average of 5 readings
      weightVal = weight;
      Serial.print("Weight: ");
      Serial.print(weight, 2);
      Serial.print(" g, ");
    } else {
      Serial.print("Weight: sensor not ready, ");
    }

    // Print readings
    Serial.print("Humidity: ");
    Serial.print(humidity, 1);
    Serial.print(" %, ");
    Serial.print("Temp: ");
    Serial.print(temperature, 1);
    Serial.print(" °C, ");
    Serial.print("Soil: ");
    Serial.println(soilValue);

    // Send measurements to Supabase
    sendToSupabase(ID, humidity, temperature, soilValue, weightVal);
  }
}
