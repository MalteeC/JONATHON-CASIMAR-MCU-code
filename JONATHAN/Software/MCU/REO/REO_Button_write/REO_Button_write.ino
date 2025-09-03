#define PIN_DATA_NEG 1
#define PIN_DATA_POS 0
#define PIN_CLK      3

volatile bool sending = false;
volatile uint8_t bitIndex = 0;
volatile uint8_t targetBit = 255;
volatile uint8_t frameCounter = 0;

const uint8_t holdFrames = 10;

portMUX_TYPE mux = portMUX_INITIALIZER_UNLOCKED;

void IRAM_ATTR onDataNegRise() {
  portENTER_CRITICAL_ISR(&mux);
  if (targetBit < 8) {
    sending = true;
    bitIndex = 0;
    frameCounter++;
    if (frameCounter >= holdFrames) {
      targetBit = 255;     // Clear target
      frameCounter = 0;
    }
  }
  portEXIT_CRITICAL_ISR(&mux);
}

void IRAM_ATTR onClockRise() {
  portENTER_CRITICAL_ISR(&mux);
  if (sending && bitIndex < 8) {
    // Prepare next bit ahead of time (held through falling edge)
    if ((bitIndex + 1) == targetBit) {
      pinMode(PIN_DATA_POS, OUTPUT);
      digitalWrite(PIN_DATA_POS, LOW);
    } else {
      pinMode(PIN_DATA_POS, INPUT); // let line float
    }

    bitIndex++;
    if (bitIndex >= 8) {
      sending = false;
      pinMode(PIN_DATA_POS, INPUT); // release after frame
    }
  }
  portEXIT_CRITICAL_ISR(&mux);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_DATA_NEG, INPUT);
  pinMode(PIN_CLK, INPUT);
  pinMode(PIN_DATA_POS, INPUT); // float when idle

  attachInterrupt(digitalPinToInterrupt(PIN_DATA_NEG), onDataNegRise, RISING);
  attachInterrupt(digitalPinToInterrupt(PIN_CLK), onClockRise, RISING);

  Serial.println("Press 1–8 to simulate button press for 1 second.");
}

void loop() {
  if (Serial.available()) {
    char c = Serial.read();
    if (c >= '1' && c <= '8') {
      uint8_t btn = c - '1';  // bit position
      portENTER_CRITICAL(&mux);
      targetBit = btn;
      frameCounter = 0;
      portEXIT_CRITICAL(&mux);
      Serial.print("Simulating button ");
      Serial.print(c);
      Serial.println(" for ~1 second...");
    }
  }
}
