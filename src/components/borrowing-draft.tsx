'use client';
import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Undo2, Redo2, ArrowLeft, ArrowRight } from 'lucide-react';
import { DoublyLinkedList } from '@/lib/structures';
import {
  UndoRedoStackManager,
  type InventoryRecord,
  type NamedRecord,
} from '@/lib/inventory-structures';
import { submitDraft } from '@/app/coursework-actions';

type DraftItem = { inventory_id: string; name: string; quantity: number; maximum: number };
type DraftAction =
  | { type: 'ADD'; item: DraftItem }
  | { type: 'REMOVE'; item: DraftItem };

export function BorrowingDraft({ inventory, labs }: { inventory: InventoryRecord[]; labs: NamedRecord[] }) {
  // Doubly Linked List dengan pointer prev & next untuk navigasi item draf
  const list = useRef(new DoublyLinkedList<DraftItem>());
  // 2 Stack Manual (UndoStack & RedoStack) menggunakan operasi push() & pop()
  const history = useRef(new UndoRedoStackManager<DraftAction>());
  const [, render] = useState(0);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();
  const router = useRouter();

  const refresh = () => render((n) => n + 1);
  const items = list.current.toArray();
  const eligible = inventory.filter(
    (i) => i.status === 'active' && ['Baik', 'Sangat Baik'].includes(i.condition_status) && i.available_stock > 0
  );

  function applyAdd(item: DraftItem) {
    const existing = list.current.find(item.inventory_id);
    if (existing) {
      list.current.update(item.inventory_id, {
        ...existing,
        quantity: Math.min(item.maximum, existing.quantity + item.quantity),
      });
    } else {
      list.current.append(item.inventory_id, { ...item });
    }
  }

  function applyRemove(item: DraftItem) {
    const existing = list.current.find(item.inventory_id);
    if (!existing) return;
    if (existing.quantity > item.quantity) {
      list.current.update(item.inventory_id, {
        ...existing,
        quantity: existing.quantity - item.quantity,
      });
    } else {
      list.current.remove(item.inventory_id);
    }
  }

  function add(item: InventoryRecord) {
    if (list.current.size >= 50 && !list.current.find(item.id)) {
      setMessage('Maksimal 50 jenis alat per pengajuan.');
      return;
    }
    const existing = list.current.find(item.id);
    if (existing && existing.quantity >= item.available_stock) return;
    const unitItem: DraftItem = {
      inventory_id: item.id,
      name: item.name,
      quantity: 1,
      maximum: item.available_stock,
    };
    applyAdd(unitItem);
    // Push ke Undo Stack (dan otomatis reset Redo Stack)
    history.current.record({ type: 'ADD', item: unitItem });
    refresh();
  }

  function removeItem(item: DraftItem) {
    const snapshot = { ...item };
    applyRemove(snapshot);
    // Push ke Undo Stack
    history.current.record({ type: 'REMOVE', item: snapshot });
    refresh();
  }

  function handleUndo() {
    // Pop dari Undo Stack -> Push ke Redo Stack
    const action = history.current.undo();
    if (!action) return;
    if (action.type === 'ADD') {
      applyRemove(action.item);
      setMessage(`Undo: Membatalkan penambahan "${action.item.name}" (${action.item.quantity} unit).`);
    } else {
      applyAdd(action.item);
      setMessage(`Undo: Mengembalikan "${action.item.name}" (${action.item.quantity} unit) ke draf.`);
    }
    refresh();
  }

  function handleRedo() {
    // Pop dari Redo Stack -> Push kembali ke Undo Stack
    const action = history.current.redo();
    if (!action) return;
    if (action.type === 'ADD') {
      applyAdd(action.item);
      setMessage(`Redo: Menambahkan kembali "${action.item.name}" (${action.item.quantity} unit).`);
    } else {
      applyRemove(action.item);
      setMessage(`Redo: Menghapus kembali "${action.item.name}" (${action.item.quantity} unit).`);
    }
    refresh();
  }

  return (
    <div className="detail-grid">
      <section className="card">
        <h2>Pilih alat praktikum</h2>
        <p>Susun daftar alat, lalu ajukan seluruh daftar dalam satu proses.</p>
        <input
          aria-label="Cari alat draf"
          placeholder="Cari nama atau kode alat…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="draft-picker">
          {eligible
            .filter((i) => (i.name + ' ' + i.inventory_code).toLowerCase().includes(search.toLowerCase()))
            .map((i) => (
              <div className="list-row" key={i.id}>
                <div>
                  <Link className="text-link" href={'/inventory/' + i.id}>
                    {i.name}
                  </Link>
                  <small>
                    {i.inventory_code} · {labs.find((l) => l.id === i.laboratory_id)?.name} · {i.available_stock}{' '}
                    tersedia
                  </small>
                </div>
                <button className="button" disabled={pending} onClick={() => add(i)}>
                  Tambah
                </button>
              </div>
            ))}
          {!eligible.length && <p>Belum ada alat yang tersedia untuk dipinjam.</p>}
        </div>
      </section>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>Daftar alat saya · {items.length}</h2>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="button"
              disabled={pending || history.current.undoStack.isEmpty()}
              onClick={handleUndo}
              title={
                history.current.undoStack.peek()
                  ? `Undo: ${history.current.undoStack.peek()?.item.name}`
                  : 'Tidak ada aksi untuk di-Undo'
              }
            >
              <Undo2 size={15} /> Undo ({history.current.undoStack.size})
            </button>
            <button
              type="button"
              className="button"
              disabled={pending || history.current.redoStack.isEmpty()}
              onClick={handleRedo}
              title={
                history.current.redoStack.peek()
                  ? `Redo: ${history.current.redoStack.peek()?.item.name}`
                  : 'Tidak ada aksi untuk di-Redo'
              }
            >
              <Redo2 size={15} /> Redo ({history.current.redoStack.size})
            </button>
          </div>
        </div>
        <p>Menggunakan 2 Stack manual (Undo & Redo) serta Doubly Linked List (pointer prev/next) untuk navigasi item.</p>
        {items.length > 0 && (
          <div className="notice">
            <div className="actions" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="button"
                disabled={pending}
                onClick={() => {
                  list.current.previous();
                  refresh();
                }}
              >
                <ArrowLeft size={14} /> Prev
              </button>
              <strong aria-live="polite">{list.current.current()?.name}</strong>
              <button
                type="button"
                className="button"
                disabled={pending}
                onClick={() => {
                  list.current.next();
                  refresh();
                }}
              >
                Next <ArrowRight size={14} />
              </button>
            </div>
            <small>Navigasi Doubly Linked List berpindah menggunakan pointer prev & next.</small>
          </div>
        )}
        {items.map((i) => (
          <div className="list-row" key={i.inventory_id}>
            <div>
              <strong>{i.name}</strong>
              <label>
                Jumlah
                <input
                  aria-label={'Jumlah ' + i.name}
                  type="number"
                  min={1}
                  max={i.maximum}
                  value={i.quantity}
                  disabled={pending}
                  onChange={(e) => {
                    const quantity = Number(e.target.value);
                    if (Number.isInteger(quantity) && quantity >= 1 && quantity <= i.maximum) {
                      list.current.update(i.inventory_id, { ...i, quantity });
                      refresh();
                    }
                  }}
                />
              </label>
            </div>
            <button type="button" className="button" disabled={pending} onClick={() => removeItem(i)}>
              Hapus dari draf
            </button>
          </div>
        ))}
        <form
          className="data-form"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            fd.set(
              'items',
              JSON.stringify(list.current.toArray().map((i) => ({ inventory_id: i.inventory_id, quantity: i.quantity })))
            );
            for (const name of ['start', 'end'])
              fd.set(name, new Date(String(fd.get(name)) + '+07:00').toISOString());
            start(async () => {
              try {
                const result = await submitDraft(fd);
                setMessage(result.error || result.message || `${result.count} permintaan berhasil diajukan.`);
                if (!result.error) {
                  list.current.clear();
                  history.current.clear();
                  refresh();
                  router.refresh();
                }
              } catch {
                setMessage('Koneksi terputus. Periksa Peminjaman sebelum mencoba lagi.');
              }
            });
          }}
        >
          <label>
            Mulai (WIB)
            <input type="datetime-local" name="start" required />
          </label>
          <label>
            Batas kembali (WIB)
            <input type="datetime-local" name="end" required />
          </label>
          <label className="full">
            Tujuan praktikum
            <textarea name="purpose" required minLength={5} maxLength={5000} />
          </label>
          <label>
            Mata pelajaran
            <input name="subject" />
          </label>
          <label>
            Guru pembimbing
            <input name="supervisor" />
          </label>
          <div className="full actions">
            <button className="button primary" disabled={pending || !items.length}>
              {pending ? 'Mengirim…' : 'Ajukan seluruh daftar'}
            </button>
            <Link href="/app/borrowings" className="text-link">
              Lihat peminjaman
            </Link>
          </div>
          {message && (
            <div className="notice full" role="status">
              {message}
            </div>
          )}
        </form>
      </section>
    </div>
  );
}