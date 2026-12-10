import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as mqtt from 'mqtt';
import { SupabaseService } from '../supabase/supabase.service';
import { SlotsService } from '../slots/slots.service';

const MAX_PAYLOAD_BYTES = 1024;
const ALLOWED_SLOT_STATUSES = new Set(['free', 'occupied', 'available']);

@Injectable()
export class MqttService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MqttService.name);
  private client: mqtt.MqttClient | null = null;
  private username = '';

  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseService: SupabaseService,
    private readonly slotsService: SlotsService,
  ) {}

  onModuleInit() {
    this.username = (this.configService.get<string>('AIO_USERNAME') || '').trim();
    const key = (this.configService.get<string>('AIO_KEY') || '').trim();
    const brokerUrl =
      this.configService.get<string>('AIO_MQTT_URL') || 'mqtts://io.adafruit.com';

    if (!this.username || !key) {
      this.logger.warn('AIO_USERNAME or AIO_KEY missing; MQTT broker connection skipped.');
      return;
    }

    this.client = mqtt.connect(brokerUrl, {
      username: this.username,
      password: key,
      reconnectPeriod: 3000,
      connectTimeout: 10000,
    });

    const feeds = [
      'depots-slot-status',
      'parking-slots',
      'parking-events',
      'depots-entry-gate',
      'depots-exit-gate',
      'depots-barrier',
    ];

    this.client.on('connect', () => {
      this.logger.log(`Connected to Adafruit IO MQTT as ${this.username}`);
      const topics = feeds.map((feed) => `${this.username}/feeds/${feed}`);
      this.client?.subscribe(topics, (err) => {
        if (err) {
          this.logger.error(`MQTT subscribe failed: ${err.message}`);
        } else {
          this.logger.log(`Subscribed to feeds: ${feeds.join(', ')}`);
        }
      });
    });

    this.client.on('reconnect', () => {
      this.logger.warn('Reconnecting to Adafruit IO MQTT...');
    });

    this.client.on('error', (err) => {
      this.logger.error(`MQTT client error: ${err.message}`);
    });

    this.client.on('message', async (topic, payloadBuf) => {
      if (payloadBuf.byteLength > MAX_PAYLOAD_BYTES) {
        this.logger.warn(
          `Dropped oversized MQTT payload (${payloadBuf.byteLength}B) on ${topic}`,
        );
        return;
      }

      const rawText = payloadBuf.toString('utf8').trim();
      if (!rawText) return;

      try {
        await this.handleMessage(topic, rawText);
      } catch (err: any) {
        this.logger.error(`Error handling MQTT message on ${topic}: ${err?.message || err}`);
      }
    });
  }

  onModuleDestroy() {
    if (this.client) {
      this.client.end(true);
      this.client = null;
    }
  }

  publishFeed(feedKey: string, value: string | Record<string, unknown>) {
    if (!this.client || !this.client.connected || !this.username) {
      this.logger.warn(`Cannot publish to ${feedKey}: MQTT client not connected.`);
      return;
    }

    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_PAYLOAD_BYTES) {
      this.logger.warn(`Refused to publish >1KB payload to ${feedKey}`);
      return;
    }

    const topic = `${this.username}/feeds/${feedKey}`;
    this.client.publish(topic, serialized, { qos: 0, retain: false }, (err) => {
      if (err) {
        this.logger.error(`Failed to publish to ${topic}: ${err.message}`);
      } else {
        this.logger.log(`Published to ${topic}: ${serialized}`);
      }
    });
  }

  private async handleMessage(topic: string, rawText: string) {
    const feedKey = topic.split('/feeds/')[1];
    if (!feedKey) return;

    if (feedKey === 'depots-slot-status' || feedKey === 'parking-slots') {
      await this.handleSlotUpdate(rawText);
      return;
    }

    if (feedKey === 'depots-barrier') {
      this.logger.log(`Barrier feed state received: ${rawText}`);
      return;
    }

    if (feedKey === 'depots-entry-gate' || feedKey === 'depots-exit-gate' || feedKey === 'parking-events') {
      this.logger.log(`Gate/Event feed [${feedKey}]: ${rawText}`);
    }
  }

  private async handleSlotUpdate(rawText: string) {
    let parsed: any = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return;
    }

    // Supports either { slot_label: "B1-01", status: "occupied" } or { slots: [{ slot_label, status }] }
    const updates: Array<{ slot_label?: string; status?: string }> = Array.isArray(parsed?.slots)
      ? parsed.slots
      : parsed?.slot_label
        ? [parsed]
        : [];

    if (updates.length === 0) return;

    const supabase = this.supabaseService.getClient();
    const nowIso = new Date().toISOString();

    for (const item of updates) {
      const slotLabel = (item.slot_label || '').trim();
      const normalizedStatus = (item.status || '').trim().toLowerCase() === 'available'
        ? 'free'
        : (item.status || '').trim().toLowerCase();

      if (!slotLabel || !ALLOWED_SLOT_STATUSES.has(normalizedStatus)) continue;

      const { data: existing, error: lookupError } = await supabase
        .from('parking_slots')
        .select('id, slot_label, status, is_unavailable')
        .eq('slot_label', slotLabel)
        .maybeSingle();

      if (lookupError || !existing || existing.is_unavailable) continue;

      await supabase
        .from('parking_slots')
        .update({
          status: normalizedStatus,
          updated_at: nowIso,
        })
        .eq('id', existing.id)
        .eq('is_unavailable', false);
    }

    await this.slotsService.getSlots();
  }
}