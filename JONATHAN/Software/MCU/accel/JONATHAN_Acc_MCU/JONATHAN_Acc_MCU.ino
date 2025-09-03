#include <Wire.h>
#include <WiFi.h>
#include <WebSocketsServer.h>

// ---- WiFi Config ----
const char* ssid = "test_lan";
const char* password = "testtest";

// ---- Static IP Config ----
IPAddress local_IP(192, 168, 188, 200);    // your desired ESP32 IP
IPAddress gateway(192, 168, 1, 1);       // your router IP
IPAddress subnet(255, 255, 255, 0);      // subnet mask
IPAddress primaryDNS(8, 8, 8, 8);        // optional
IPAddress secondaryDNS(8, 8, 4, 4);      // optional

// ---- I2C Pins for ESP32-C3 ----
#define I2C_SDA 20
#define I2C_SCL 10

// ---- Sensor Addresses ----
#define MPU6050_ADDR 0x68
#define H3LIS_ADDR   0x18  // or 0x19 if SA0 is high

// ---- WebSocket Server ----
WebSocketsServer webSocket = WebSocketsServer(81);

// ---- Setup Functions ----
void initMPU6050() {
  Wire.beginTransmission(MPU6050_ADDR);
  Wire.write(0x6B);        // Power Management 1
  Wire.write(0x00);        // Wake from sleep
  Wire.endTransmission();
}

void initH3LIS331() {
  Wire.beginTransmission(H3LIS_ADDR);
  Wire.write(0x20);        // CTRL_REG1
  Wire.write(0b00100111);  // 50Hz, normal mode, XYZ enable
  Wire.endTransmission();
}

// ---- Read Functions ----
void readMPU6050Accel(int16_t &ax, int16_t &ay, int16_t &az) {
  Wire.beginTransmission(MPU6050_ADDR);
  Wire.write(0x3B); // ACCEL_XOUT_H
  Wire.endTransmission(false);
  Wire.requestFrom(MPU6050_ADDR, 6);

  if (Wire.available() == 6) {
    ax = (Wire.read() << 8) | Wire.read();
    ay = (Wire.read() << 8) | Wire.read();
    az = (Wire.read() << 8) | Wire.read();
  }
}

void readH3LIS331(int16_t &x, int16_t &y, int16_t &z) {
  Wire.beginTransmission(H3LIS_ADDR);
  Wire.write(0x28 | 0x80); // OUT_X_L + auto-increment
  Wire.endTransmission(false);
  Wire.requestFrom(H3LIS_ADDR, 6);

  if (Wire.available() == 6) {
    uint8_t xl = Wire.read();
    uint8_t xh = Wire.read();
    uint8_t yl = Wire.read();
    uint8_t yh = Wire.read();
    uint8_t zl = Wire.read();
    uint8_t zh = Wire.read();

    x = (int16_t)((xh << 8) | xl);
    y = (int16_t)((yh << 8) | yl);
    z = (int16_t)((zh << 8) | zl);
  }
}

// ---- Conversion Functions ----
float convertMPUToG(int16_t raw) {
  return raw / 16384.0; // ±2g, 16-bit
}

float convertH3ToG(int16_t raw) {
  return raw * 0.049; // ±100g → ~49mg/LSB
}

// ---- Setup ----
void setup() {
  Serial.begin(115200);
  Wire.begin(I2C_SDA, I2C_SCL);

  /*if (!WiFi.config(local_IP, gateway, subnet, primaryDNS, secondaryDNS)) {
    Serial.println("STA Failed to configure");
  }*/

  // WiFi
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500); Serial.print(".");
  }
  Serial.println("\nWiFi connected!");
  Serial.print("IP: "); Serial.println(WiFi.localIP());

  // Sensors
  initMPU6050();
  initH3LIS331();

  // WebSocket
  webSocket.begin();
  webSocket.onEvent([](uint8_t, WStype_t, uint8_t*, size_t) {});
}

// ---- Loop ----
void loop() {
  webSocket.loop();

  // Raw sensor reads
  int16_t ax_raw, ay_raw, az_raw;
  int16_t hx_raw, hy_raw, hz_raw;

  readMPU6050Accel(ax_raw, ay_raw, az_raw);
  readH3LIS331(hx_raw, hy_raw, hz_raw);

  // Convert to g
  float ax = convertMPUToG(ax_raw);
  float ay = convertMPUToG(ay_raw);
  float az = convertMPUToG(az_raw);

  float hx = convertH3ToG(hx_raw);
  float hy = convertH3ToG(hy_raw);
  float hz = convertH3ToG(hz_raw);

  // Create JSON string manually
  String json = "{";
  json += "\"timestamp\":" + String(millis()) + ",";
  json += "\"hammerExperiment\":[" + String(hx, 2) + "," + String(hy, 2) + "," + String(hz, 2) + "],";
  json += "\"vibrationExperiment\":{";
  json += "\"top\":[" + String(ax, 2) + "," + String(ay, 2) + "," + String(az, 2) + "],";
  json += "\"bottom\":[0,0,0]";
  json += "}}";

  Serial.println(json);

  // Send over WebSocket
  webSocket.broadcastTXT(json);
  delay(50); // ~20Hz
}
