'use client';

import { useState } from 'react';
import { CalendarClock, CheckCircle2 } from 'lucide-react';
import { DataForm } from './ui';
import { dateTime } from '@/lib/data';

export function ReturnChecklistCard({ loan }: { loan: any }) {
  const [checkedReturned, setCheckedReturned] = useState(true);
  const [condition, setCondition] = useState('Baik');
  const [locationRoom, setLocationRoom] = useState('');
  const [receivedBy, setReceivedBy] = useState('');
  const [extraNotes, setExtraNotes] = useState('');

  const items = loan.borrowing_details || [];
  const isAlreadyReturned = ['Return Requested', 'Returned', 'Completed'].includes(loan.status);

  const combinedNote = [
    locationRoom ? `Dikembalikan di: ${locationRoom}` : '',
    receivedBy ? `Diterima oleh: ${receivedBy}` : '',
    extraNotes ? `Catatan: ${extraNotes}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  return (
    <div
      style={{
        border: isAlreadyReturned ? '1px solid #86efac' : '1px solid #e4e4e7',
        background: isAlreadyReturned ? '#f0fdf4' : '#ffffff',
        borderRadius: '14px',
        padding: '16px',
        marginBottom: '14px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#ea580c' }}>{loan.borrowing_code}</span>
          <h3 style={{ margin: '2px 0 4px', fontSize: '16px', color: '#090d16' }}>
            {items.map((d: any) => `${d.inventory?.name || 'Alat Praktikum'} (${d.quantity || 1} unit)`).join(', ') ||
              loan.purpose}
          </h3>
          <p style={{ fontSize: '13px', color: '#52525b', margin: 0 }}>
            Tujuan peminjaman: <strong>{loan.purpose}</strong>
          </p>
        </div>

        <span className={'badge ' + (isAlreadyReturned ? 'green' : 'amber')}>
          {loan.status === 'Return Requested'
            ? 'Menunggu Verifikasi Petugas'
            : loan.status === 'Returned' || loan.status === 'Completed'
              ? 'Sudah Dikembalikan'
              : 'Sedang Dipinjam'}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '10px',
          background: '#f8fafc',
          padding: '10px 12px',
          borderRadius: '10px',
          marginTop: '12px',
          fontSize: '12.5px',
          border: '1px solid #e2e8f0',
        }}
      >
        <div>
          <CalendarClock size={14} style={{ verticalAlign: 'middle', marginRight: 5, color: '#2563eb' }} />
          Mulai Pinjam: <strong>{dateTime(loan.borrowing_date)}</strong>
        </div>
        <div>
          <CalendarClock size={14} style={{ verticalAlign: 'middle', marginRight: 5, color: '#ea580c' }} />
          Batas Kembali: <strong>{dateTime(loan.expected_return_date)}</strong>
        </div>
      </div>

      {isAlreadyReturned ? (
        <div style={{ marginTop: '12px', fontSize: '13px', color: '#15803d', fontWeight: 600 }}>
          <CheckCircle2 size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
          Pengembalian alat untuk transaksi ini sudah tercatat.
        </div>
      ) : (
        <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 12px',
              borderRadius: '10px',
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13.5px',
              color: '#9a3412',
            }}
          >
            <input
              type="checkbox"
              checked={checkedReturned}
              onChange={(e) => setCheckedReturned(e.target.checked)}
              style={{ width: 18, height: 18 }}
            />
            <span>Centang: Saya sudah mengembalikan alat praktikum ini</span>
          </label>

          <div>
            <span style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Centang Kondisi Barang Saat Dikembalikan:
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {['Baik', 'Rusak Ringan', 'Rusak Berat', 'Hilang'].map((opt) => (
                <label
                  key={opt}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 12px',
                    borderRadius: '8px',
                    border:
                      condition === opt
                        ? opt === 'Baik'
                          ? '1.5px solid #16a34a'
                          : '1.5px solid #dc2626'
                        : '1px solid #d4d4d8',
                    background:
                      condition === opt ? (opt === 'Baik' ? '#f0fdf4' : '#fef2f2') : '#ffffff',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={condition === opt}
                    onChange={() => setCondition(opt)}
                  />
                  {opt === 'Baik' ? '✓ Kondisi Baik (Tidak Rusak)' : `⚠ ${opt}`}
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600 }}>
              Dikembalikan di Mana (Ruangan / Meja) <span className="required">*</span>
              <input
                type="text"
                placeholder="Contoh: Meja Petugas Lab Biologi / Rak 2 Labkom 1"
                value={locationRoom}
                onChange={(e) => setLocationRoom(e.target.value)}
                style={{ marginTop: '4px', width: '100%' }}
              />
            </label>

            <label style={{ fontSize: '13px', fontWeight: 600 }}>
              Diterima Oleh Siapa (Petugas / Guru) <span className="required">*</span>
              <input
                type="text"
                placeholder="Contoh: Pak Hendra (Petugas Lab) / Bu Rina"
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
                style={{ marginTop: '4px', width: '100%' }}
              />
            </label>
          </div>

          <label style={{ fontSize: '13px', fontWeight: 600 }}>
            Catatan Kondisi Alat (Opsional)
            <textarea
              rows={2}
              placeholder="Contoh: Alat lengkap, lensa bersih, tidak ada kerusakan..."
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              style={{ marginTop: '4px', width: '100%' }}
            />
          </label>

          {checkedReturned && locationRoom.trim() && receivedBy.trim() ? (
            <DataForm
              kind="transition"
              submit="Simpan & Konfirmasi Pengembalian"
              after="/app/returns"
              fields={[
                { name: 'borrowing_id', label: 'ID', value: loan.id, type: 'hidden' },
                { name: 'status', label: 'Status', value: 'Return Requested', type: 'hidden' },
                { name: 'condition', label: 'Kondisi', value: condition, type: 'hidden' },
                { name: 'note', label: 'Catatan', value: combinedNote, type: 'hidden' },
              ]}
            />
          ) : (
            <p style={{ fontSize: '12px', color: '#ea580c', margin: 0, fontWeight: 600 }}>
              * Centang konfirmasi pengembalian serta isi lokasi pengembalian dan nama penerima untuk menyimpan data.
            </p>
          )}
        </div>
      )}
    </div>
  );
}