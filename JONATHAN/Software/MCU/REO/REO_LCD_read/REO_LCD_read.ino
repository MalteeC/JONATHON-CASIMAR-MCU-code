#include <Arduino.h>

#define PIN_CLK       3   // Clock input (rising edge)
#define PIN_DATA      2   // Serial data input

#define FRAME_BITS    (FRAME_BYTES * 8)
#define FRAME_BYTES   1024
#define FRAME_GAP_US  20000
#define BASE64_OUTPUT_SIZE (((FRAME_BYTES + 2) / 3) * 4 + 1)

volatile uint8_t bitBuffer[FRAME_BYTES];
volatile uint8_t frameBits[FRAME_BYTES];
volatile int bitIndex = 0;
volatile int frameBitCount = 0;

volatile uint32_t lastClkTime = 0;
volatile bool frameReady = false;

char base64Output[BASE64_OUTPUT_SIZE];
char printedBase64Output[BASE64_OUTPUT_SIZE];
const char base64_table[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

// Append single bit to byte-aligned buffer
void IRAM_ATTR appendBitToBuffer(bool bit) {
  if (bitIndex >= FRAME_BITS) return;

  int byteIndex = bitIndex / 8;
  int bitPos = 7 - (bitIndex % 8);  // MSB first

  if (bit)
    bitBuffer[byteIndex] |= (1 << bitPos);
  else
    bitBuffer[byteIndex] &= ~(1 << bitPos);

  bitIndex++;
}

// ISR: triggered on clock rising edge
void IRAM_ATTR onClockRising() {
  uint32_t now = micros();
  uint32_t delta = now - lastClkTime;
  lastClkTime = now;

  if (delta > FRAME_GAP_US) {
    int byteCount = (bitIndex + 7) / 8;
    memcpy((void*)frameBits, (const void*)bitBuffer, byteCount);
    frameBitCount = bitIndex;
    memset((void*)bitBuffer, 0, FRAME_BYTES);
    bitIndex = 0;
    frameReady = true;
    return;
  }

  bool bit = digitalRead(PIN_DATA);
  appendBitToBuffer(bit);
}

// Custom Base64 encoder (no library)
void simpleBase64Encode(char *output, const uint8_t *data, int inputLength) {
  int i = 0, j = 0;

  while (i < inputLength) {
    uint32_t octet_a = i < inputLength ? data[i++] : 0;
    uint32_t octet_b = i < inputLength ? data[i++] : 0;
    uint32_t octet_c = i < inputLength ? data[i++] : 0;

    uint32_t triple = (octet_a << 16) | (octet_b << 8) | octet_c;

    output[j++] = base64_table[(triple >> 18) & 0x3F];
    output[j++] = base64_table[(triple >> 12) & 0x3F];
    output[j++] = (i > inputLength + 1) ? '=' : base64_table[(triple >> 6) & 0x3F];
    output[j++] = (i > inputLength)     ? '=' : base64_table[triple & 0x3F];
  }

  output[j] = '\0';  // null-terminate
}

// Setup: configure serial and interrupt
void setup() {
  Serial.begin(115200);
  Serial.println("Sniffer with ISR + Base64 ready.");

  pinMode(PIN_CLK, INPUT_PULLUP);
  pinMode(PIN_DATA, INPUT_PULLUP);

  attachInterrupt(digitalPinToInterrupt(PIN_CLK), onClockRising, RISING);
}

void loop() {
  if (frameReady) {
    frameReady = false;

    int byteCount;
    noInterrupts();
    byteCount = (frameBitCount + 7) / 8;  // total valid bytes in the frame
    interrupts();

    // Encode to base64
    simpleBase64Encode(base64Output, (const uint8_t*)frameBits, 1024);

    // Only print if changed (optional)
    if (strcmp(printedBase64Output, base64Output) != 0) {
      Serial.println(base64Output);  // clean frame, no prefix, ends in \n
      strcpy(printedBase64Output, base64Output);
    }
  }
}
