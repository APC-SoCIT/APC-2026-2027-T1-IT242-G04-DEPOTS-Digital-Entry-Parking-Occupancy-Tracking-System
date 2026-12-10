#include <ESP8266WiFi.h>
#include <Servo.h>
#include "Adafruit_MQTT.h"
#include "Adafruit_MQTT_Client.h"
#include "secrets.h"

// Hardware Pin Mapping (NodeMCU V3)
const int ENTRY_SERVO_PIN = 5;   // D1 (GPIO5)
const int EXIT_SERVO_PIN  = 4;   // D2 (GPIO4)
const int GREEN_LED_PIN   = 14;  // D5 (GPIO14) - Active LOW
const int RED_LED_PIN     = 12;  // D6 (GPIO12) - Active LOW

const int BARRIER_CLOSED  = 0;
const int BARRIER_OPEN    = 90;

Servo entryBarrier;
Servo exitBarrier;

WiFiClient client;
Adafruit_MQTT_Client mqtt(&client, AIO_SERVER, AIO_SERVERPORT, AIO_USERNAME, AIO_KEY);

// Subscribe to your 3 W4rds DEPOTS feeds
Adafruit_MQTT_Subscribe entryGateSub  = Adafruit_MQTT_Subscribe(&mqtt, AIO_USERNAME "/feeds/depots-entry-gate");
Adafruit_MQTT_Subscribe exitGateSub   = Adafruit_MQTT_Subscribe(&mqtt, AIO_USERNAME "/feeds/depots-exit-gate");
Adafruit_MQTT_Subscribe slotStatusSub = Adafruit_MQTT_Subscribe(&mqtt, AIO_USERNAME "/feeds/depots-slot-status");

unsigned long lastPingTime = 0;

void setSlotOccupied(bool occupied) {
  digitalWrite(GREEN_LED_PIN, occupied ? HIGH : LOW);
  digitalWrite(RED_LED_PIN,   occupied ? LOW  : HIGH);
}

// Moves one servo at a time and detaches to prevent USB power brownouts
void moveBarrier(Servo &barrier, int pin, int targetAngle) {
  barrier.write(targetAngle);
  barrier.attach(pin, 500, 2400);
  delay(600);
  barrier.detach();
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
      while (1);
    }
  }
  Serial.println("MQTT Connected!");
}

void setup() {
  Serial.begin(115200);
  delay(100);

  pinMode(GREEN_LED_PIN, OUTPUT);
  pinMode(RED_LED_PIN, OUTPUT);

  // Default state: Slot FREE (Green LED ON) and both barriers closed at 0 deg
  setSlotOccupied(false);
  moveBarrier(entryBarrier, ENTRY_SERVO_PIN, BARRIER_CLOSED);
  moveBarrier(exitBarrier, EXIT_SERVO_PIN, BARRIER_CLOSED);

  // Connect to 2.4 GHz Wi-Fi
  WiFi.mode(WIFI_STA);
  Serial.print("\nConnecting to Wi-Fi: ");
  Serial.println(WLAN_SSID);
  WiFi.begin(WLAN_SSID, WLAN_PASS);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWi-Fi Connected! IP: " + WiFi.localIP().toString());

  // Register MQTT subscriptions before connecting
  mqtt.subscribe(&entryGateSub);
  mqtt.subscribe(&exitGateSub);
  mqtt.subscribe(&slotStatusSub);
}

void loop() {
  MQTT_connect();

  Adafruit_MQTT_Subscribe *subscription;
  while ((subscription = mqtt.readSubscription(100))) {
    if (subscription == &entryGateSub) {
      char *cmd = (char *)entryGateSub.lastread;
      Serial.print("Entry Gate Command: ");
      Serial.println(cmd);
      if (strcasecmp(cmd, "OPEN") == 0 || strcmp(cmd, "90") == 0) {
        moveBarrier(entryBarrier, ENTRY_SERVO_PIN, BARRIER_OPEN);
      } else if (strcasecmp(cmd, "CLOSE") == 0 || strcmp(cmd, "0") == 0) {
        moveBarrier(entryBarrier, ENTRY_SERVO_PIN, BARRIER_CLOSED);
      }
    }

    if (subscription == &exitGateSub) {
      char *cmd = (char *)exitGateSub.lastread;
      Serial.print("Exit Gate Command: ");
      Serial.println(cmd);
      if (strcasecmp(cmd, "OPEN") == 0 || strcmp(cmd, "90") == 0) {
        moveBarrier(exitBarrier, EXIT_SERVO_PIN, BARRIER_OPEN);
      } else if (strcasecmp(cmd, "CLOSE") == 0 || strcmp(cmd, "0") == 0) {
        moveBarrier(exitBarrier, EXIT_SERVO_PIN, BARRIER_CLOSED);
      }
    }

    if (subscription == &slotStatusSub) {
      char *status = (char *)slotStatusSub.lastread;
      Serial.print("Slot Status Update: ");
      Serial.println(status);
      if (strcasecmp(status, "OCCUPIED") == 0) {
        setSlotOccupied(true);
      } else if (strcasecmp(status, "FREE") == 0) {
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
