#include <Wire.h>

#define SDA_PIN 20
#define SCL_PIN 10

void setup() {
  Wire.begin(SDA_PIN, SCL_PIN);
  Serial.begin(115200);
  delay(1000);
  Serial.println("Scanning...");

  for (byte addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.print("Found I2C device at 0x");
      Serial.println(addr, HEX);
      delay(10);
    }
  }

  Serial.println("Done.");
}

void loop() {}
