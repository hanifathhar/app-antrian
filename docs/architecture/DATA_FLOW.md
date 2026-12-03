# ALUR DATA SISTEM (DATA FLOW)
## Aplikasi Pemanggilan Antrian SIMRS (Queue SIMRS)
**Versi Dokumen:** 1.0.0  
**Tanggal:** 09 November 2026  

---

## 1. ALUR PANGGIL BERIKUTNYA (CALL NEXT)

```mermaid
sequenceDiagram
    autonumber
    actor OP as Operator (Loket 1)
    participant UI as Dashboard Operator
    participant API as Queue API (/api/queue/call-next)
    participant SIMRS as SIMRS DB (mlite_antrian_loket)
    participant QDB as Queue SIMRS DB (Prisma)
    participant SSE as SSE Event Broadcaster
    actor TV as Smart TV Display

    OP->>UI: Klik tombol "Panggil Berikutnya"
    UI->>API: POST /api/queue/call-next { counterCode: "1", type: "Loket" }
    
    rect rgb(240, 248, 255)
        Note over API,SIMRS: Transaksi Terisolasi (Atomic Selection)
        API->>SIMRS: BEGIN TRANSACTION
        API->>SIMRS: SELECT kd, noantrian FROM mlite_antrian_loket<br/>WHERE postdate = CURDATE() AND status = '0' AND type = ?<br/>ORDER BY kd ASC LIMIT 1 FOR UPDATE
        SIMRS-->>API: Row kandidat (kd: 50, noantrian: "3")
        API->>SIMRS: UPDATE mlite_antrian_loket<br/>SET status = '1', loket = '1', end_time = CURTIME()<br/>WHERE kd = 50 AND status = '0'
        SIMRS-->>API: affectedRows: 1
        API->>SIMRS: COMMIT TRANSACTION
    end

    rect rgb(245, 255, 245)
        Note over API,QDB: Simpan Event ke Event Store Internal
        API->>QDB: INSERT INTO queue_call_events<br/>(sourceQueueKd: 50, eventType: 'CALLED', noantrian: '3', loket: '1')
        API->>QDB: INSERT INTO queue_command_logs (action: 'CALL_NEXT')
    end

    API->>SSE: Broadcast Event CALLED { kd: 50, noantrian: "3", loket: "1" }
    SSE-->>TV: Stream SSE Event (id, data)
    TV->>TV: Highlight nomor antrian 3 kuning & putar audio "Nomor antrian 3 menuju Loket 1"
    API-->>UI: Response HTTP 200 { success: true, data: { kd: 50, noantrian: "3", status: "1" } }
    UI->>UI: Update status kartu "Sedang Dipanggil": 3
```

---

## 2. ALUR PANGGIL ULANG (RECALL)

```mermaid
sequenceDiagram
    autonumber
    actor OP as Operator (Loket 1)
    participant UI as Dashboard Operator
    participant API as Queue API (/api/queue/50/recall)
    participant SIMRS as SIMRS DB (mlite_antrian_loket)
    participant QDB as Queue SIMRS DB (Prisma)
    participant SSE as SSE Event Broadcaster
    actor TV as Smart TV Display

    OP->>UI: Klik tombol "Panggil Ulang"
    UI->>API: POST /api/queue/50/recall
    
    Note over API,SIMRS: Verifikasi Status Eksisting (Read-Only)
    API->>SIMRS: SELECT kd, status, noantrian, loket FROM mlite_antrian_loket WHERE kd = 50
    SIMRS-->>API: Row (kd: 50, status: '1', noantrian: '3', loket: '1')
    
    rect rgb(255, 250, 240)
        Note over API,SIMRS: ZERO DML SIMRS: Status tetap '1', tidak ada INSERT baru!
    end

    rect rgb(245, 255, 245)
        Note over API,QDB: Terbitkan Event Baru di Database Internal
        API->>QDB: INSERT INTO queue_call_events<br/>(id: UUID, sourceQueueKd: 50, eventType: 'RECALLED', ...)
        API->>QDB: INSERT INTO queue_command_logs (action: 'RECALL')
    end

    API->>SSE: Broadcast Event RECALLED { kd: 50, noantrian: "3", loket: "1", eventId: UUID }
    SSE-->>TV: Stream SSE Event
    TV->>TV: Trigger animasi kedip & antrekan pemutaran audio
    API-->>UI: Response HTTP 200 { success: true, data: { ... } }
```

---

## 3. ALUR SELESAIKAN PELAYANAN (COMPLETE)

```mermaid
sequenceDiagram
    autonumber
    actor OP as Operator (Loket 1)
    participant UI as Dashboard Operator
    participant API as Queue API (/api/queue/50/complete)
    participant SIMRS as SIMRS DB (mlite_antrian_loket)
    participant QDB as Queue SIMRS DB (Prisma)
    participant SSE as SSE Event Broadcaster
    actor TV as Smart TV Display

    OP->>UI: Konfirmasi modal "Ya, Selesaikan"
    UI->>API: POST /api/queue/50/complete
    
    API->>SIMRS: UPDATE mlite_antrian_loket<br/>SET status = '2', end_time = CURTIME()<br/>WHERE kd = 50 AND status = '1'
    SIMRS-->>API: affectedRows: 1
    
    API->>QDB: INSERT INTO queue_call_events (eventType: 'COMPLETED')
    API->>QDB: INSERT INTO queue_command_logs (action: 'COMPLETE')
    
    API->>SSE: Broadcast Event COMPLETED { kd: 50 }
    SSE-->>TV: Stream SSE Event (Refresh daftar aktif & antrian berikutnya)
    API-->>UI: Response HTTP 200 { success: true }
    UI->>UI: Reset kartu aktif & update tabel riwayat
```

