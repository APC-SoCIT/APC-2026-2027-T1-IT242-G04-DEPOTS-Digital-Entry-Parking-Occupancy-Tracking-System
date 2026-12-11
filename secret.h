#include <ESP8266WiFi.h>
#include <Servo.h>
#include "Adafruit_MQTT.h"
#include "Adafruit_MQTT_Client.h"
#include "secrets.h"

// Adafruit IO Broker Settings
#define AIO_SERVER      "io.adafruit.com"
#define AIO_SERVERPORT  1883

// Hardware Pin Mapping (Matches your physical NodeMCU wiring)
const int ENTRY_SERVO_PIN = 4;   // IO4 (1st Servo - Entry Gate)
const int EXIT_SERVO_PIN  = 5;   // IO5 (2nd Servo - Exit Gate)
const int GREEN_LED_PIN   = 13;  // IO13 - Active LOW (Slot FREE)
const int RED_LED_PIN     = 12;  // IO12 - Active LOW (Slot OCCUPIED)

const int BARRIER_CLOSED  = 0;
const int BARRIER_OPEN    = 90;

Servo entryBarrier;
Servo exitBarrier;

WiFiClient client;
Adafruit_MQTT_Client mqtt(&client, AIO_SERVER, AIO_SERVERPORT, AIO_USERNAME, AIO_KEY);

// Subscribe to active DEPOTS feeds
Adafruit_MQTT_Subscribe entryGateSub  = Adafruit_MQTT_Subscribe(&mqtt, AIO_USERNAME "/feeds/depots-entry-gate");
Adafruit_MQTT_Subscribe exitGateSub   = Adafruit_MQTT_Subscribe(&mqtt, AIO_USERNAME "/feeds/depots-exit-gate");
Adafruit_MQTT_Subscribe slotStatusSub = Adafruit_MQTT_Subscribe(&mqtt, AIO_USERNAME "/feeds/depots-slot-status");

unsigned long lastPingTime = 0;

void setSlotOccupied(bool occupied) {
  digitalWrite(GREEN_LED_PIN, occupied ? HIGH : LOW);
  digitalWrite(RED_LED_PIN,   occupied ? LOW  : HIGH);
}

// Attach only while rotating, then detach so the servo draws zero idle current
void moveBarrier(Servo &barrier, int pin, int targetAngle) {
  barrier.attach(pin, 500, 2400);
  barrier.write(targetAngle);
  for (int i = 0; i < 8; i++) {
    delay(100);
    yield(); // Keep Wi-Fi and ESP8266 watchdog stable during movement
  }
  barrier.detach();
}

void getPayloadString(Adafruit_MQTT_Subscribe &sub, char *outBuf, size_t bufSize) {
  size_t len = sub.datalen;
  if (len >= bufSize) {
    len = bufSize - 1;
  }
  memcpy(outBuf, sub.lastread, len);
  outBuf[len] = '\0';
}

// Handles both plain ("OPEN" / "CLOSE") and JSON payloads
void applyBarrierCommand(const char *cmd, Servo &barrier, int pin) {
  String upperCmd = String(cmd);
  upperCmd.toUpperCase();

  if (upperCmd.indexOf("OPEN") >= 0 || upperCmd == "90") {
    moveBarrier(barrier, pin, BARRIER_OPEN);
  } else if (upperCmd.indexOf("CLOSE") >= 0 || upperCmd == "0") {
    moveBarrier(barrier, pin, BARRIER_CLOSED);
  }
}

void MQTT_connect() {
  if (mqtt.connected()) return;

  Serial.print("Connecting to Adafruit IO MQTT... ");
  int8_t ret;
  uint8_t retries = 3;

  while ((ret = mqtt.connect()) != 0) {
    Serial.println(mqtt.connectErrorString(ret));
    Serial.println("Retrying MQTT in 5 seconds...");
    mqtt.disconnect();
    delay(5000);
    if (--retries == 0) {
      Serial.println("MQTT retry limit reached, will try again on next loop.");
      return;
    }
  }
  Serial.println("MQTT Connected!");
}

void setup() {
  Serial.begin(115200);
  delay(100);

  pinMode(GREEN_LED_PIN, OUTPUT);
  pinMode(RED_LED_PIN, OUTPUT);
  setSlotOccupied(false); // Green LED turns ON immediately on boot

  // Connect to 2.4GHz Wi-Fi first before moving servos
  WiFi.mode(WIFI_STA);
  Serial.print("\nConnecting to Wi-Fi: ");
  Serial.println(WLAN_SSID);
  WiFi.begin(WLAN_SSID, WLAN_PASS);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWi-Fi Connected! IP: " + WiFi.localIP().toString());

  // Close barriers sequentially after Wi-Fi stabilizes
  moveBarrier(entryBarrier, ENTRY_SERVO_PIN, BARRIER_CLOSED);
  moveBarrier(exitBarrier, EXIT_SERVO_PIN, BARRIER_CLOSED);

  // Register MQTT subscriptions
  mqtt.subscribe(&entryGateSub);
  mqtt.subscribe(&exitGateSub);
  mqtt.subscribe(&slotStatusSub);
}

void loop() {
  MQTT_connect();

  char payload[128];
  Adafruit_MQTT_Subscribe *subscription;

  while ((subscription = mqtt.readSubscription(100))) {
    if (subscription == &entryGateSub) {
      getPayloadString(entryGateSub, payload, sizeof(payload));
      Serial.print("Entry Gate Command: ");
      Serial.println(payload);
      applyBarrierCommand(payload, entryBarrier, ENTRY_SERVO_PIN);
    }

    if (subscription == &exitGateSub) {
      getPayloadString(exitGateSub, payload, sizeof(payload));
      Serial.print("Exit Gate Command: ");
      Serial.println(payload);
      applyBarrierCommand(payload, exitBarrier, EXIT_SERVO_PIN);
    }

    if (subscription == &slotStatusSub) {
      getPayloadString(slotStatusSub, payload, sizeof(payload));
      Serial.print("Slot Status Update: ");
      Serial.println(payload);
      String upperStatus = String(payload);
      upperStatus.toUpperCase();
      if (upperStatus.indexOf("OCCUPIED") >= 0) {
        setSlotOccupied(true);
      } else if (upperStatus.indexOf("FREE") >= 0) {
        setSlotOccupied(false);
      }
    }
  }

  // Ping broker every 30 seconds to keep the connection alive
  if (millis() - lastPingTime > 30000) {
    if (!mqtt.ping()) {
      mqtt.disconnect();
    }
    lastPingTime = millis();
  }
}
