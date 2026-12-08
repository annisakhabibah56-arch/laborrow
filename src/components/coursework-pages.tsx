import Link from 'next/link';
import { Package, DoorOpen } from 'lucide-react';
import { db } from '@/lib/supabase/server';
import { rows, type Row } from '@/lib/data';
import { PageTitle } from './ui';
import { BorrowingDraft } from './borrowing-draft';
import { QueuePanel, LabQueuePanel, type QueueEntry, type LabQueueEntry } from './queue-panel';
import { InventoryExplorer } from './inventory-explorer';
import {
  buildInventoryTree,
  buildOrderedQueue,
  canManageLab,
  type InventoryRecord,
  type NamedRecord,
} from '@/lib/inventory-structures';

export async function DraftPage() {
  const [inventory, allLabs] = await Promise.all([rows('inventory'), rows('laboratories')]);
  const labs = allLabs.filter((l) => l.laboratory_code !== 'SRV');
  const validLabIds = new Set(labs.map((l) => l.id));
  const filteredInventory = inventory.filter((i) => validLabIds.has(i.laboratory_id));
  return (
    <>
      <PageTitle title="Rencanakan praktikum" description="Susun kebutuhan alat dan ajukan daftar peminjaman." />
      <BorrowingDraft inventory={filteredInventory as InventoryRecord[]} labs={labs as NamedRecord[]} />
    </>
  );
}

export async function QueuePage({
  user,
  params = {},
}: {
  user: { id: string; role: string; email?: string; name?: string; class_name?: string };
  params?: Record<string, string | undefined>;
}) {
  const [all, allLabs] = await Promise.all([rows('borrowings'), rows('laboratories')]);
  const labs = allLabs.filter((l) => l.laboratory_code !== 'SRV');
  const allowed = labs.filter((l) => canManageLab(user, l));
  const allowedLabIds = new Set(allowed.map((l) => String(l.id)));

  // Bangun Queue FIFO di kode tanpa mengosongkannya dengan dequeue() saat render
  const filteredTools = all.filter(
    (b) =>
      b.status === 'Pending' &&
      allowedLabIds.has(String(b.laboratory_id)) &&
      (user.role === 'admin' || b.user_id !== user.id)
  ) as QueueEntry[];
  const toolQueue = buildOrderedQueue(filteredTools);
  const pendingTools = toolQueue.toArray();

  const client = await db();
  const { data: rawPendingLabs } = await client
    .from('schedules')
    .select('*, laboratories(id, name, laboratory_code, responsible_user_id), profiles(name, role)')
    .eq('status', 'Pending');

  const filteredLabs: LabQueueEntry[] = ((rawPendingLabs || []) as Row[])
    .filter(
      (s) =>
        s.laboratories?.laboratory_code !== 'SRV' &&
        canManageLab(user, s.laboratories) &&
        (user.role === 'admin' || s.user_id !== user.id)
    )
    .map((s) => ({
      id: String(s.id),
      laboratory_id: String(s.laboratory_id),
      user_id: String(s.user_id),
      activity_name: String(s.activity_name || ''),
      class_name: s.class_name,
      teacher_name: s.teacher_name,
      start_datetime: String(s.start_datetime || ''),
      end_datetime: String(s.end_datetime || ''),
      created_at: String(s.created_at || ''),
      requester_name: s.profiles?.name || 'Pengguna',
    }));

  const labQueue = buildOrderedQueue(filteredLabs);
  const pendingLabs = labQueue.toArray();
  const activeTab = params.tab === 'labs' ? 'labs' : 'tools';

  return (
    <>
      <PageTitle
        eyebrow="PINTU VERIFIKASI (FIFO QUEUE)"
        title="Antrean Verifikasi"
        description="Proses persetujuan peminjaman alat praktikum dan penggunaan ruang laboratorium sesuai urutan masuk (FIFO)."
      />
      <div className="actions section" style={{ marginTop: 0, marginBottom: '20px', flexWrap: 'wrap' }}>
        <Link className={'button ' + (activeTab === 'tools' ? 'primary' : '')} href="?tab=tools">
          <Package size={16} /> Verifikasi Alat ({pendingTools.length})
        </Link>
        <Link className={'button ' + (activeTab === 'labs' ? 'primary' : '')} href="?tab=labs">
          <DoorOpen size={16} /> Verifikasi Ruang Lab ({pendingLabs.length})
        </Link>
      </div>
      {activeTab === 'tools' ? (
        <QueuePanel entries={pendingTools} labs={allowed as NamedRecord[]} userId={user.id} />
      ) : (
        <LabQueuePanel
          entries={pendingLabs}
          labs={allowed as NamedRecord[]}
          userId={user.id}
          userRole={user.role}
        />
      )}
    </>
  );
}

export async function ExplorerPage() {
  const [inventory, allLabs, categories] = await Promise.all([
    rows('inventory'),
    rows('laboratories'),
    rows('categories'),
  ]);
  const labs = allLabs.filter((l) => l.laboratory_code !== 'SRV');
  const validLabIds = new Set(labs.map((l) => l.id));
  const filteredInventory = inventory.filter((i) => validLabIds.has(i.laboratory_id)) as InventoryRecord[];

  const tree = buildInventoryTree(labs as NamedRecord[], categories as NamedRecord[], filteredInventory);

  return (
    <>
      <PageTitle
        title="Jelajah inventaris"
        description={`Total ${tree.value.aggUnits ?? 0} unit tersedia dari ${tree.value.aggTotal ?? 0} total aset (dihitung rekursif dari Tree).`}
      />
      <InventoryExplorer
        inventory={filteredInventory}
        labs={labs as NamedRecord[]}
        categories={categories as NamedRecord[]}
      />
    </>
  );
}