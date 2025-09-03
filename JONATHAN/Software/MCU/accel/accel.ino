#include <Wire.h>
#include <WiFi.h>
#include <ArduinoWebsockets.h>

using namespace websockets;

// Wi-Fi credentials
const char* ssid = "testwifi";
const char* password = "12345678";

// WebSocket server (change to your real server IP/host)
const char* websockets_server_host = "192.168.125.15";  // e.g., your PC IP
const uint16_t websockets_server_port = 8080;

WebsocketsClient client;

#define SDA_PIN 20
#define SCL_PIN 10

#define MPU6050_ADDR 0x68
#define MPU6050_PWR_MGMT_1 0x6B
#define MPU6050_ACCEL_XOUT_H 0x3B

#define H3LIS331DL_ADDR 0x19
#define H3LIS331DL_CTRL_REG1 0x20
#define H3LIS331DL_CTRL_REG4 0x23
#define H3LIS331DL_OUT_X_L 0x28

float h3_offset[3] = {0, 0, 0};

void setup() {
  Serial.begin(115200);
  Wire.begin(SDA_PIN, SCL_PIN);

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected.");

  // Connect to WebSocket server
  String ws_url = String("ws://") + websockets_server_host + ":" + websockets_server_port + "/";
  client.onMessage([](WebsocketsMessage msg) {
    Serial.print("Received: ");
    Serial.println(msg.data());
  });

  bool connected = client.connect(ws_url);
  if (connected) {
    Serial.println("WebSocket connected");
  } else {
    Serial.println("WebSocket connection failed");
  }

  initMPU6050(MPU6050_ADDR);
  initH3LIS331DL(H3LIS331DL_ADDR);
}

void loop() {
  static unsigned long lastRead = 0;
  client.poll();  // Keep connection alive

  if (millis() - lastRead >= 1000) {
    lastRead = millis();

    float mpu[3], h3[3];
    readMPU6050Accel(MPU6050_ADDR, mpu);
    readH3LIS331DLAccel(H3LIS331DL_ADDR, h3);

    String json = "{";
    json += "\"timestamp\": " + String(millis()) + ",";
    json += "\"hammerExperiment\": [";
    json += String(mpu[0], 2) + "," + String(mpu[1], 2) + "," + String(mpu[2], 2) + "],";
    json += "\"vibrationExperiment\": {\"top\": [";
    json += String(h3[0], 2) + "," + String(h3[1], 2) + "," + String(h3[2], 2);
    json += "], \"bottom\": [0,0,0]}}";

    Serial.println(json);  // Optional: for debugging
    if (client.available()) {
      client.send(json);
    }
  }
}

void initMPU6050(uint8_t addr) {
  Wire.beginTransmission(addr);
  Wire.write(MPU6050_PWR_MGMT_1);
  Wire.write(0x00); // Wake up
  Wire.endTransmission();
}

void readMPU6050Accel(uint8_t addr, float* accel) {
  uint8_t raw[6];
  readRegisters(addr, MPU6050_ACCEL_XOUT_H, raw, 6);
  for (int i = 0; i < 3; i++) {
    int16_t val = (raw[i * 2] << 8) | raw[i * 2 + 1];
    accel[i] = (val / 16384.0) * 9.80665;  // Convert g to m/s²
  }
}

void initH3LIS331DL(uint8_t addr) {
  Wire.beginTransmission(addr);
  Wire.write(H3LIS331DL_CTRL_REG1);
  Wire.write(0b00100111);
  Wire.endTransmission();

  Wire.beginTransmission(addr);
  Wire.write(H3LIS331DL_CTRL_REG4);
  Wire.write(0b00110000);
  Wire.endTransmission();

  delay(100);
  calibrateH3LIS331DL(addr);
}

void calibrateH3LIS331DL(uint8_t addr) {
  float sum[3] = {0, 0, 0};
  const int samples = 100;

  for (int i = 0; i < samples; i++) {
    float acc[3];
    readH3LISAccelRaw(addr, acc);
    for (int j = 0; j < 3; j++) sum[j] += acc[j];
    delay(5);
  }

  for (int i = 0; i < 3; i++) h3_offset[i] = sum[i] / samples;
  h3_offset[2] -= 9.80665;
}

void readH3LISAccelRaw(uint8_t addr, float* accel) {
  uint8_t raw[6];
  readRegisters(addr, H3LIS331DL_OUT_X_L | 0x80, raw, 6);
  for (int i = 0; i < 3; i++) {
    int16_t val = (raw[i * 2 + 1] << 8) | raw[i * 2];
    accel[i] = val * 0.17652;  // LSB to m/s²
  }
}

void readH3LIS331DLAccel(uint8_t addr, float* accel) {
  float raw[3];
  readH3LISAccelRaw(addr, raw);
  for (int i = 0; i < 3; i++) {
    accel[i] = raw[i] - h3_offset[i];
  }
}

void readRegisters(uint8_t addr, uint8_t reg, uint8_t* buffer, uint8_t len) {
  Wire.beginTransmission(addr);
  Wire.write(reg);
  Wire.endTransmission(false);
  Wire.requestFrom(addr, len);
  for (int i = 0; i < len && Wire.available(); i++) {
    buffer[i] = Wire.read();
  }
}
