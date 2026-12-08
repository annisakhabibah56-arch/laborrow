'use client';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { buildOrderedQueue, getQueueRear } from '@/lib/inventory-structures';
import { processLabQueue, processQueue } from '@/app/coursework-actions';

export type QueueEntry = {
  id: string;
  laboratory_id: string;
  borrowing_code: string;
  purpose: string;
  queue_order: number;
  user_id: string;
  created_at: string;
};

export type LabQueueEntry = {
  id: string;
  laboratory_id: string;
  user_id: string;
  activity_name: string;
  class_name?: string | null;
  teacher_name?: string | null;
  start_datetime: string;
  end_datetime: string;
  created_at: string;
  requester_name?: string;
};

export type QueueOpLog = {
  op: 'ENQUEUE' | 'DEQUEUE' | 'PEEK';
  code: string;
  size: number;
  waktu: string;
};

function nowWib(): string {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date());
}

export function QueuePanel({
  entries,
  labs,
  userId,
}: {
  entries: QueueEntry[];
  labs: { id: string; name: string }[];
  userId: string;
}) {
  const [labId, setLabId] = useState(labs[0]?.id || '');
  const [message, setMessage] = useState('');
  const [opLogs, setOpLogs] = useState<QueueOpLog[]>([]);
  const [pending, start] = useTransition();
  const router = useRouter();
  const knownIdsRef = useRef<Set<string>>(new Set());

  const queue = useMemo(() => {
    const filtered = entries.filter((e) => e.laboratory_id === labId);
    return buildOrderedQueue(filtered);
  }, [entries, labId]);

  const first = queue.peek();
  const rear = getQueueRear(queue);
  const currentSize = queue.size;

  useEffect(() => {
    const items = queue.toArray();
    const prevIds = knownIdsRef.current;
    const newlyArrived = items.filter((it) => !prevIds.has(it.id));

    if (prevIds.size === 0 && items.length > 0) {
      setOpLogs((prev) => [
        {
          op: 'PEEK',
          code: items[0].borrowing_code,
          size: items.length,
          waktu: nowWib(),
        },
        ...prev.slice(0, 14),
      ]);
    } else if (newlyArrived.length > 0) {
      setOpLogs((prev) => [
        ...newlyArrived.map((item, idx) => ({
          op: 'ENQUEUE' as const,
          code: item.borrowing_code,
          size: items.length - newlyArrived.length + idx + 1,
          waktu: nowWib(),
        })),
        ...prev,
      ].slice(0, 15));
    }

    knownIdsRef.current = new Set(items.map((i) => i.id));
  }, [queue]);

  if (!labs.length) {
    return (
      <div className="notice">
        Anda tidak memiliki laboratorium yang berada di bawah wewenang verifikasi Anda. Peminjaman alat Lab IPA diverifikasi oleh Petugas Lab, sedangkan alat Lab Komputer diverifikasi oleh Guru TIK.
      </div>
    );
  }

  return (
    <>
      <div className="notice">
        Permintaan diproses sesuai urutan masuk per laboratorium (<strong>FIFO Queue</strong>). Persetujuan dan penolakan mengambil permintaan pertama dalam antrean ruangan yang menjadi wewenang Anda.
      </div>

      <label>
        Laboratorium Wewenang Anda
        <select
          value={labId}
          onChange={(e) => {
            knownIdsRef.current = new Set();
            setLabId(e.target.value);
            setMessage('');
          }}
        >
          {labs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid three section" style={{ marginBottom: '16px' }}>
        <div className="card">
          <small className="muted">FRONT (peek)</small>
          <div>
            <strong>{first ? first.borrowing_code : '—'}</strong>
          </div>
          <small>{first ? first.purpose : 'Antrean kosong'}</small>
        </div>
        <div className="card">
          <small className="muted">REAR (ekor)</small>
          <div>
            <strong>{rear ? rear.borrowing_code : '—'}</strong>
          </div>
          <small>{rear ? `Urutan #${rear.queue_order}` : 'Antrean kosong'}</small>
        </div>
        <div className="card">
          <small className="muted">SIZE (panjang antrean)</small>
          <div>
            <strong>{currentSize} item</strong>
          </div>
          <small>{currentSize > 0 ? 'Siap diproses FIFO' : 'Tidak ada antrean'}</small>
        </div>
      </div>

      <div className="detail-grid section">
        <section className="card">
          <h2>Urutan verifikasi · {currentSize}</h2>
          {queue.toArray().map((entry, index) => (
            <div className="list-row" key={entry.id}>
              <div>
                <strong>
                  {index + 1}. {entry.borrowing_code} {index === 0 && <span className="badge amber">FRONT</span>}
                </strong>
                <small>
                  {entry.purpose} · nomor antrean {entry.queue_order}
                </small>
              </div>
              <Link className="text-link" href={`/app/borrowings/${entry.id}?mode=verification`}>
                Verifikasi / Detail
              </Link>
            </div>
          ))}
          {!first && <p>Tidak ada permintaan menunggu pada ruangan ini.</p>}
        </section>

        <section className="card">
          <h2>Proses permintaan pertama</h2>
          {first ? (
            <>
              <p>
                <strong>{first.borrowing_code}</strong> · {first.purpose}
              </p>
              {first.user_id === userId ? (
                <div className="notice">
                  Ini permintaan Anda sendiri. Petugas atau Admin lain yang berwenang harus memprosesnya.
                </div>
              ) : (
                <form
                  className="data-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    fd.set('laboratory', labId);
                    fd.set('expected', first.id);
                    const targetCode = first.borrowing_code;
                    start(async () => {
                      try {
                        const r = await processQueue(fd);
                        if (r.error) {
                          setMessage(r.error);
                          return;
                        }
                        const statusText = r.message || `DEQUEUE ${targetCode}, sisa antrean ${Math.max(0, currentSize - 1)}`;
                        setMessage(statusText);
                        setOpLogs((prev) => [
                          {
                            op: 'DEQUEUE',
                            code: r.code || targetCode,
                            size: typeof r.remaining === 'number' ? r.remaining : Math.max(0, currentSize - 1),
                            waktu: nowWib(),
                          },
                          ...prev.slice(0, 14),
                        ]);
                        router.refresh();
                      } catch {
                        setMessage('Permintaan gagal. Muat ulang untuk memeriksa status terakhir.');
                      }
                    });
                  }}
                >
                  <label className="full">
                    Keputusan
                    <select name="decision">
                      <option value="Approved">Setujui peminjaman</option>
                      <option value="Rejected">Tolak dengan alasan</option>
                    </select>
                  </label>
                  <label className="full">
                    Catatan / alasan penolakan
                    <textarea name="note" maxLength={5000} />
                  </label>
                  <button className="button primary" disabled={pending}>
                    {pending ? 'Memproses…' : 'Simpan keputusan (Dequeue)'}
                  </button>
                </form>
              )}
            </>
          ) : (
            <p>Antrean kosong.</p>
          )}
          {message && (
            <p className="notice" role="status">
              {message}
            </p>
          )}
        </section>
      </div>

      <section className="card section" style={{ marginTop: '16px' }}>
        <h3>Log Operasi Queue (FIFO)</h3>
        {opLogs.length === 0 ? (
          <p>Belum ada operasi tercatat pada sesi ini.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Operasi</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Kode</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Size</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Waktu</th>
                </tr>
              </thead>
              <tbody>
                {opLogs.map((log, i) => (
                  <tr key={`${log.op}-${log.code}-${log.waktu}-${i}`}>
                    <td style={{ padding: '6px 8px' }}>
                      <strong>{log.op}</strong>
                    </td>
                    <td style={{ padding: '6px 8px' }}>{log.code}</td>
                    <td style={{ padding: '6px 8px' }}>{log.size}</td>
                    <td style={{ padding: '6px 8px' }}>{log.waktu}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export function LabQueuePanel({
  entries,
  labs,
  userId,
  userRole,
}: {
  entries: LabQueueEntry[];
  labs: { id: string; name: string }[];
  userId: string;
  userRole: string;
}) {
  const [labId, setLabId] = useState(labs[0]?.id || '');
  const [message, setMessage] = useState('');
  const [opLogs, setOpLogs] = useState<QueueOpLog[]>([]);
  const [pending, start] = useTransition();
  const router = useRouter();

  const labQueue = useMemo(() => {
    const filtered = entries.filter((e) => e.laboratory_id === labId);
    return buildOrderedQueue(filtered);
  }, [entries, labId]);

  const first = labQueue.peek();
  const rear = getQueueRear(labQueue);
  const currentSize = labQueue.size;

  if (!labs.length) {
    return (
      <div className="notice">
        Anda tidak memiliki laboratorium yang berada di bawah wewenang verifikasi Anda.
      </div>
    );
  }

  return (
    <>
      <div className="notice">
        Pengajuan pemakaian ruang laboratorium diproses secara <strong>FIFO Queue</strong>. Hanya pengajuan terdepan (<strong>FRONT</strong>) pada lab terpilih yang dapat disetujui atau ditolak terlebih dahulu.
      </div>

      <label>
        Laboratorium Wewenang Anda
        <select
          value={labId}
          onChange={(e) => {
            setLabId(e.target.value);
            setMessage('');
          }}
        >
          {labs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid three section" style={{ marginBottom: '16px' }}>
        <div className="card">
          <small className="muted">FRONT (peek)</small>
          <div>
            <strong>{first ? first.activity_name : '—'}</strong>
          </div>
          <small>{first ? `Kelas ${first.class_name || '—'}` : 'Antrean kosong'}</small>
        </div>
        <div className="card">
          <small className="muted">REAR (ekor)</small>
          <div>
            <strong>{rear ? rear.activity_name : '—'}</strong>
          </div>
          <small>{rear ? `Kelas ${rear.class_name || '—'}` : 'Antrean kosong'}</small>
        </div>
        <div className="card">
          <small className="muted">SIZE (panjang antrean)</small>
          <div>
            <strong>{currentSize} jadwal</strong>
          </div>
          <small>{currentSize > 0 ? 'Menunggu verifikasi FIFO' : 'Tidak ada antrean'}</small>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '12px' }}>Antrean Pengajuan Ruang Laboratorium ({currentSize})</h2>
        {currentSize === 0 ? (
          <p>Tidak ada pengajuan pemakaian ruang laboratorium yang menunggu persetujuan pada lab ini.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {labQueue.toArray().map((s, idx) => {
              const isFront = first?.id === s.id;
              const isOwn = s.user_id === userId && userRole !== 'admin';
              return (
                <div
                  key={s.id}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    border: isFront ? '1px solid #f97316' : '1px solid #e4e4e7',
                    background: isFront ? '#fff7ed' : '#fafafa',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <strong>
                      #{idx + 1} · {s.activity_name} (Kelas {s.class_name || '—'})
                    </strong>
                    <span className="badge amber">{isFront ? 'FRONT · Siap Diproses' : 'Menunggu Giliran FIFO'}</span>
                  </div>
                  <small style={{ display: 'block', color: '#52525b', marginTop: '4px' }}>
                    Guru Mapel: <strong>{s.teacher_name || '—'}</strong> · Pemohon: {s.requester_name || 'Pengguna'}
                  </small>
                  {isFront ? (
                    isOwn ? (
                      <div className="notice" style={{ marginTop: '10px' }}>
                        Ini pengajuan ruang lab milik Anda sendiri. Admin atau pengelola lain harus memprosesnya.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                        {(['scheduled', 'Rejected'] as const).map((decision) => (
                          <button
                            key={decision}
                            type="button"
                            className={decision === 'scheduled' ? 'button primary' : 'button'}
                            disabled={pending}
                            onClick={() => {
                              const fd = new FormData();
                              fd.set('laboratory', labId);
                              fd.set('expected', s.id);
                              fd.set('decision', decision);
                              const labelCode = `${s.activity_name} (${s.class_name || '—'})`;
                              start(async () => {
                                const r = await processLabQueue(fd);
                                if (r.error) {
                                  setMessage(r.error);
                                  return;
                                }
                                setMessage(r.message || `DEQUEUE ${labelCode}, sisa antrean ${Math.max(0, currentSize - 1)}`);
                                setOpLogs((prev) => [
                                  {
                                    op: 'DEQUEUE',
                                    code: r.code || labelCode,
                                    size: typeof r.remaining === 'number' ? r.remaining : Math.max(0, currentSize - 1),
                                    waktu: nowWib(),
                                  },
                                  ...prev.slice(0, 14),
                                ]);
                                router.refresh();
                              });
                            }}
                          >
                            {decision === 'scheduled' ? 'Setujui Ruang Lab (Dequeue)' : 'Tolak (Dequeue)'}
                          </button>
                        ))}
                      </div>
                    )
                  ) : (
                    <small style={{ display: 'block', color: '#71717a', marginTop: '8px' }}>
                      Terkunci sesuai prinsip FIFO — selesaikan antrean #1 terlebih dahulu.
                    </small>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {message && (
          <p className="notice" role="status" style={{ marginTop: '12px' }}>
            {message}
          </p>
        )}
      </div>

      {opLogs.length > 0 && (
        <section className="card section" style={{ marginTop: '16px' }}>
          <h3>Log Operasi Queue Ruang Lab</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Operasi</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Jadwal</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Size</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Waktu</th>
                </tr>
              </thead>
              <tbody>
                {opLogs.map((log, i) => (
                  <tr key={`${log.op}-${log.code}-${log.waktu}-${i}`}>
                    <td style={{ padding: '6px 8px' }}>
                      <strong>{log.op}</strong>
                    </td>
                    <td style={{ padding: '6px 8px' }}>{log.code}</td>
                    <td style={{ padding: '6px 8px' }}>{log.size}</td>
                    <td style={{ padding: '6px 8px' }}>{log.waktu}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}