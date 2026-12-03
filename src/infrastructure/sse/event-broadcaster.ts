export interface BroadcastQueueEvent {
  id: string; // Unique event UUID
  eventType: "CALLED" | "RECALLED" | "COMPLETED" | "SKIPPED";
  kd: number;
  noantrian: string;
  type: string;
  loket: string;
  timestamp: string; // ISO String
}

type ClientListener = (event: BroadcastQueueEvent) => void;

class EventBroadcaster {
  private listeners: Set<ClientListener> = new Set();
  private recentEvents: BroadcastQueueEvent[] = [];
  private readonly maxRecent = 20;

  /**
   * Mendaftarkan listener baru (koneksi SSE client)
   */
  subscribe(listener: ClientListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Menerbitkan event baru ke seluruh display dan operator yang terhubung
   */
  broadcast(event: BroadcastQueueEvent) {
    // Simpan ke buffer recent events
    this.recentEvents.unshift(event);
    if (this.recentEvents.length > this.maxRecent) {
      this.recentEvents.pop();
    }

    // Distribusikan ke semua listener aktif
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (err) {
        console.error("[SSE_BROADCAST_ERROR] Gagal mengirim event ke listener:", err);
      }
    }
  }

  /**
   * Mengambil event terbaru untuk replay saat reconnect
   */
  getRecentEvents(): BroadcastQueueEvent[] {
    return [...this.recentEvents];
  }

  /**
   * Jumlah client aktif yang terhubung
   */
  get activeClientsCount(): number {
    return this.listeners.size;
  }
}

declare global {
  // eslint-disable-next-line no-var
  var eventBroadcasterGlobal: EventBroadcaster | undefined;
}

export const eventBroadcaster =
  globalThis.eventBroadcasterGlobal ?? new EventBroadcaster();

if (process.env.NODE_ENV !== "production") {
  globalThis.eventBroadcasterGlobal = eventBroadcaster;
}

