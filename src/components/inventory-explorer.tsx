'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  buildInventoryTree,
  buildInventoryGraph,
  insertInventoryNodeToTree,
  searchHierarchy,
  type InventoryRecord,
  type NamedRecord,
  type AssetNode,
} from '@/lib/inventory-structures';
import { findTree, type TreeNode } from '@/lib/structures';

function Branch({ node }: { node: TreeNode<AssetNode> }) {
  if (!node.children.length) {
    return (
      <li>
        <span>{node.value.kind === 'item' ? 'Alat' : 'Ruang'}: </span>
        {node.value.href ? (
          <Link className="text-link" href={node.value.href}>
            {node.value.name}
          </Link>
        ) : (
          node.value.name
        )}
        {node.value.kind === 'item' && <small> · {node.value.units} unit tersedia</small>}
      </li>
    );
  }
  return (
    <li>
      <details open={node.value.kind === 'school'}>
        <summary>
          {node.value.name} <small>· {node.value.aggUnits ?? 0} unit tersedia</small>
        </summary>
        <ul className="asset-tree">
          {node.children.map((child) => (
            <Branch key={child.id} node={child} />
          ))}
        </ul>
      </details>
    </li>
  );
}

export function InventoryExplorer({
  labs,
  categories,
  inventory,
  demo = false,
}: {
  labs: NamedRecord[];
  categories: NamedRecord[];
  inventory: InventoryRecord[];
  demo?: boolean;
}) {
  const [extraItems, setExtraItems] = useState<InventoryRecord[]>([]);
  const [newName, setNewName] = useState('');
  const [newLabId, setNewLabId] = useState(labs[0]?.id || '');
  const [newCatId, setNewCatId] = useState(categories[0]?.id || '');
  const [newUnits, setNewUnits] = useState(1);

  const tree = useMemo(() => {
    const t = buildInventoryTree(labs, categories, inventory);
    for (const extra of extraItems) {
      const catName = categories.find((c) => c.id === extra.category_id)?.name;
      insertInventoryNodeToTree(t, extra, catName);
    }
    if (demo) {
      const strip = (n: TreeNode<AssetNode>) => {
        delete n.value.href;
        n.children.forEach(strip);
      };
      strip(t);
    }
    return t;
  }, [labs, categories, inventory, extraItems, demo]);

  const graph = useMemo(() => {
    const g = buildInventoryGraph(labs, categories, [...inventory, ...extraItems]);
    if (demo) for (const n of g.vertices.values()) delete n.href;
    return g;
  }, [labs, categories, inventory, extraItems, demo]);

  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState('school');
  const [from, setFrom] = useState(labs[0] ? 'lab:' + labs[0].id : '');
  const [to, setTo] = useState('');
  const [mode, setMode] = useState('tree');

  const root = findTree(tree, focus) || tree;
  const found = query.trim() ? searchHierarchy(tree, query) : [];
  const path = to ? graph.shortestPath(from, to) : [];
  const neighbors = graph.neighbors(from);

  return (
    <>
      <div className="actions section">
        <button className={'button ' + (mode === 'tree' ? 'primary' : '')} onClick={() => setMode('tree')}>
          Hierarki inventaris
        </button>
        <button className={'button ' + (mode === 'graph' ? 'primary' : '')} onClick={() => setMode('graph')}>
          Hubungan antar-data
        </button>
      </div>

      {mode === 'tree' ? (
        <section className="card">
          <h2>Telusuri laboratorium, kategori, dan alat</h2>
          <div className="filters">
            <input
              value={query}
              aria-label="Cari pada hierarki"
              placeholder="Cari nama pada seluruh hierarki…"
              onChange={(e) => setQuery(e.target.value)}
            />
            <select aria-label="Fokus hierarki" value={focus} onChange={(e) => setFocus(e.target.value)}>
              <option value="school">Semua laboratorium</option>
              {labs.map((l) => (
                <option key={l.id} value={'lab:' + l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <p>
            Total cabang terpilih: <strong>{root.value.aggUnits ?? root.value.units}</strong> unit tersedia (dari{' '}
            <strong>{root.value.aggTotal ?? root.value.totalUnits ?? root.value.units}</strong> total aset).
          </p>

          {labs.length > 0 && categories.length > 0 && (
            <form
              className="filters"
              style={{ marginTop: '10px', marginBottom: '12px' }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!newName.trim() || !newLabId || !newCatId) return;
                const item: InventoryRecord = {
                  id: 'sim-' + Date.now(),
                  name: newName.trim(),
                  laboratory_id: newLabId,
                  category_id: newCatId,
                  inventory_code: 'SIM-' + (extraItems.length + 1),
                  available_stock: Math.max(0, Number(newUnits) || 0),
                  total_stock: Math.max(0, Number(newUnits) || 0),
                  status: 'active',
                  condition_status: 'Baik',
                };
                setExtraItems((prev) => [...prev, item]);
                setNewName('');
              }}
            >
              <input
                value={newName}
                placeholder="Sisipkan node alat (addTreeChild)…"
                onChange={(e) => setNewName(e.target.value)}
              />
              <select value={newLabId} onChange={(e) => setNewLabId(e.target.value)}>
                {labs.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
              <select value={newCatId} onChange={(e) => setNewCatId(e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={newUnits}
                onChange={(e) => setNewUnits(Number(e.target.value))}
                style={{ width: '90px' }}
              />
              <button className="button" type="submit">
                + Sisipkan ke Tree
              </button>
            </form>
          )}

          {query.trim() ? (
            <div>
              <p>{found.length} simpul cocok</p>
              {found.map((n) => (
                <p key={n.id}>
                  Tingkat {n.depth} ·{' '}
                  {n.href ? (
                    <Link className="text-link" href={n.href}>
                      {n.name}
                    </Link>
                  ) : (
                    n.name
                  )}{' '}
                  <small>({n.units} unit)</small>
                </p>
              ))}
            </div>
          ) : (
            <ul className="asset-tree">
              <Branch node={root} />
            </ul>
          )}
        </section>
      ) : (
        <section className="card">
          <h2>Hubungan alat–kategori–laboratorium</h2>
          <p>
            Garis berarti “tersimpan di” atau “termasuk kategori”. Hasil pencarian merupakan jalur hubungan data, bukan rute berjalan pada denah sekolah.
          </p>
          <div className="data-form">
            <label>
              Objek awal
              <select value={from} onChange={(e) => setFrom(e.target.value)}>
                <option value="">Pilih objek</option>
                {[...graph.vertices].map(([id, node]) => (
                  <option key={id} value={id}>
                    {node.kind} · {node.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Objek tujuan
              <select value={to} onChange={(e) => setTo(e.target.value)}>
                <option value="">Pilih tujuan hubungan</option>
                {[...graph.vertices].map(([id, node]) => (
                  <option key={id} value={id}>
                    {node.kind} · {node.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {from && (
            <>
              <div className="relationship-diagram" aria-label="Visual hubungan objek terpilih">
                <div className="relationship-center">{graph.vertices.get(from)?.name}</div>
                <div className="relationship-neighbors">
                  {neighbors.map((id) => (
                    <button className="button" key={id} onClick={() => setFrom(id)}>
                      {graph.vertices.get(id)?.name}
                    </button>
                  ))}
                </div>
              </div>
              <p>
                {neighbors.length} hubungan langsung · {graph.breadthFirst(from).length} objek dapat dijangkau melalui relasi.
              </p>
            </>
          )}
          {to && (
            <div className="notice">
              <h3>Jalur hubungan terpendek</h3>
              {path.length ? (
                <>
                  <p>{path.length - 1} relasi</p>
                  <ol>
                    {path.map((id) => (
                      <li key={id}>
                        {graph.vertices.get(id)?.name}{' '}
                        {graph.vertices.get(id)?.href && (
                          <Link className="text-link" href={graph.vertices.get(id)!.href!}>
                            Buka
                          </Link>
                        )}
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p>Kedua objek tidak terhubung pada data yang tersedia.</p>
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}