# Product Backlog – DEPOTS

**Student / Faculty / Staff** *(Priority: HIGH)*
* **User Story:** As a student, faculty, or staff member, I want to register my vehicle at the BMO office so that I receive an RFID card linked to my APC ID.
* **Acceptance Criteria:**
  1. Present valid APC ID and vehicle OR/CR at BMO.
  2. Staff enters name, APC ID number, role, and plate number into the system.
  3. System assigns a unique RFID card UID linked to the user record.
  4. User receives physical RFID card.
  5. Lost cards can be deactivated and reissued.

---

**Student / Faculty / Staff** *(Priority: HIGH)*
* **User Story:** As a registered driver, I want to tap my RFID card at the entrance so that the boom barrier opens and my entry is logged automatically.
* **Acceptance Criteria:**
  1. Tap card on reader (≤5 cm).
  2. System validates card and checks if the lot is full.
  3. If valid and not full, boom barrier opens within 2 seconds.
  4. Entry logged with name, role, plate, timestamp, and camera snapshot.
  5. If invalid or full, red LED lights up and barrier stays closed.

---

**Student / Faculty / Staff** *(Priority: HIGH)*
* **User Story:** As a driver, I want to see green/red LEDs above each slot to find a free space, and exit without tapping my card.
* **Acceptance Criteria:**
  1. Each slot has an LED: green = free, red = occupied.
  2. Overhead camera updates LED status within 5 seconds after a vehicle parks or leaves.
  3. If all slots are full, RFID reader rejects new taps.
  4. Exit side uses an automatic sensor (no RFID reader).
  5. Sensor opens exit gate within 1 second; system logs exit with timestamp.

---

**Visitor** *(Priority: HIGH)*
* **User Story:** As a visitor, I want to receive a temporary RFID card from the guard so that I can park without permanent registration.
* **Acceptance Criteria:**
  1. Visitor provides name, plate number, and purpose to the guard.
  2. Guard uses a tablet to log details and assign a temporary RFID card.
  3. Visitor taps card to enter; entry logged as "visitor" with details.
  4. Upon exit, visitor returns card; guard marks it returned in the system.
  5. If not returned within 24 hours, admin receives an alert and can deactivate the card.

---

**Security Guard** *(Priority: HIGH)*
* **User Story:** As a security guard, I want to monitor the guard dashboard and manually manage entry so that I can oversee parking operations and handle exceptions.
* **Acceptance Criteria:**
  1. Guard logs in and sees a simplified dashboard (slot map + recent entries log).
  2. Guard can issue temporary RFID cards to visitors using a tablet.
  3. Guard has a physical button to manually open the boom barrier for emergencies.
  4. System logs all manual overrides with timestamp and guard name.
  5. Guard can view recent entries to verify vehicle activity.

---

**Admin (BMO)** *(Priority: HIGH)*
* **User Story:** As a BMO administrator, I want to see a real-time map of parking slots and live counters so that I can monitor occupancy and know when the lot is full.
* **Acceptance Criteria:**
  1. Dashboard shows a color-coded slot map (green = free, red = occupied, grey = unknown).
  2. Counters display total cars, students, faculty/staff, and visitors currently inside.
  3. Data refreshes every 10 seconds.
  4. When the lot is full, the dashboard highlights "PARKING FULL".
  5. Guards see a simplified view (only the slot map and recent entries log).

---

**Admin (BMO)** *(Priority: HIGH)*
* **User Story:** As a BMO administrator, I want to view parking usage analytics on the dashboard so that I can make data-driven decisions for future parking planning.
* **Acceptance Criteria:**
  1. Dashboard displays daily peak entry hour.
  2. Shows average occupancy per hour and total unique users per day (split by student, faculty/staff, visitor).
  3. Displays the RFID vs AI camera discrepancy percentage.
  4. Analytics are shown as simple charts and numbers on the dashboard.

---

**Deep Learning Camera** *(Priority: HIGH)*
* **User Story:** As the overhead deep learning camera (YOLOv5), I want to detect free/occupied parking slots and signal the backend when the lot is full so that the RFID reader blocks new entries.
* **Acceptance Criteria:**
  1. Camera scans each parking bay every 10 seconds using YOLOv5.
  2. Sends a JSON status message (e.g., `{"slot_id":12, "status":"occupied"}`) to the backend server via MQTT.
  3. Backend updates LED indicators and dashboard map.
  4. When all bays are occupied, backend sets a "FULL" flag.
  5. RFID reader checks flag: if FULL = true, any tap shows red light and barrier stays closed.
  6. When a vehicle exits and a bay becomes free, FULL flag clears within 10 seconds.

---

**Student / Faculty / Staff (Registered User)** *(Priority: MEDIUM)*
* **User Story:** As a registered user, I want to park a second vehicle so that I can still use the parking facility when needed, following APC's one-car-per-user policy.
* **Acceptance Criteria:**
  1. User informs the guard that they are parking a second vehicle.
  2. Guard follows the visitor/temporary card process.
  3. Guard collects the standard ₱30 fee in cash.
  4. Guard issues a temporary RFID card; user taps to enter.
  5. Entry is logged with a note "second vehicle – fee collected".
  6. User returns the card on exit; guard marks it returned.
