import {
  Graph,
  Queue,
  addTreeChild,
  findTree,
  traverseTree,
  type TreeNode,
} from './structures';

export type InventoryRecord = {
  id: string;
  name: string;
  laboratory_id: string;
  category_id: string;
  inventory_code: string;
  available_stock: number;
  total_stock: number;
  status: string;
  condition_status: string;
};

export type NamedRecord = { id: string; name: string };

export type AssetNode = {
  name: string;
  kind: 'school' | 'lab' | 'category' | 'item';
  units: number;        // stok asli node ini (tidak diubah oleh rekursi)
  totalUnits?: number;  // total asli node ini (tidak diubah oleh rekursi)
  aggUnits?: number;    // hasil rekursi: total sub-tree tersedia
  aggTotal?: number;    // hasil rekursi: total sub-tree keseluruhan
  href?: string;
};

// ============================================================================
// 1. IMPLEMENTASI 2 STACK MANUAL (UNDO & REDO) DENGAN PUSH / POP
// ============================================================================
export class ManualStack<T> {
  private items: T[] = [];
  private topIndex = -1;

  push(item: T): void {
    this.topIndex += 1;
    this.items[this.topIndex] = item;
  }

  pop(): T | undefined {
    if (this.isEmpty()) return undefined;
    const popped = this.items[this.topIndex];
    this.items.length = this.topIndex;
    this.topIndex -= 1;
    return popped;
  }

  peek(): T | undefined {
    if (this.isEmpty()) return undefined;
    return this.items[this.topIndex];
  }

  isEmpty(): boolean {
    return this.topIndex < 0;
  }

  get size(): number {
    return this.topIndex + 1;
  }

  clear(): void {
    this.items = [];
    this.topIndex = -1;
  }

  toArray(): T[] {
    return [...this.items];
  }
}

export class UndoRedoStackManager<T> {
  public readonly undoStack = new ManualStack<T>();
  public readonly redoStack = new ManualStack<T>();

  /** Catat aksi baru ke Undo Stack dan kosongkan Redo Stack */
  record(action: T): void {
    this.undoStack.push(action);
    this.redoStack.clear();
  }

  /** Pop dari Undo Stack, lalu Push ke Redo Stack */
  undo(): T | undefined {
    const action = this.undoStack.pop();
    if (action !== undefined) {
      this.redoStack.push(action);
    }
    return action;
  }

  /** Pop dari Redo Stack, lalu Push kembali ke Undo Stack */
  redo(): T | undefined {
    const action = this.redoStack.pop();
    if (action !== undefined) {
      this.undoStack.push(action);
    }
    return action;
  }

  clear(): void {
    this.undoStack.clear();
    this.redoStack.clear();
  }
}

// ============================================================================
// 2. HELPER QUEUE FIFO BERBASIS NODE (SATU IMPLEMENTASI DARI structures.ts)
// ============================================================================
export type QueueableItem = {
  id: string;
  queue_order?: number | null;
  created_at?: string | null;
};

/**
 * Mengurutkan item berdasarkan nomor kedatangan (queue_order / created_at) di JS
 * menggunakan insertion sort lalu menyisipkan satu per satu ke ekor Queue (enqueue).
 */
export function buildOrderedQueue<T extends QueueableItem>(items: T[]): Queue<T> {
  const ordered = [...items];
  for (let i = 1; i < ordered.length; i += 1) {
    const current = ordered[i];
    const currentOrder =
      typeof current.queue_order === 'number'
        ? current.queue_order
        : Date.parse(current.created_at || '') || i;
    let j = i - 1;
    while (j >= 0) {
      const prevOrder =
        typeof ordered[j].queue_order === 'number'
          ? (ordered[j].queue_order as number)
          : Date.parse(ordered[j].created_at || '') || j;
      if (prevOrder <= currentOrder) break;
      ordered[j + 1] = ordered[j];
      j -= 1;
    }
    ordered[j + 1] = current;
  }

  const queue = new Queue<T>();
  for (const item of ordered) {
    queue.enqueue(item);
  }
  return queue;
}

export function getQueueRear<T>(queue: Queue<T>): T | undefined {
  const list = queue.toArray();
  return list.length > 0 ? list[list.length - 1] : undefined;
}

// ============================================================================
// 3. TREE & FUNGSI REKURSIF UNTUK MENGHITUNG STOK (TANPA MENIMPA units ASLI)
// ============================================================================
export function calculateTreeStockRecursive(node: TreeNode<AssetNode>): {
  available: number;
  total: number;
} {
  if (!node.children || node.children.length === 0) {
    // Base case: node daun
    node.value.aggUnits = node.value.units || 0;
    node.value.aggTotal = node.value.totalUnits ?? node.value.units ?? 0;
  } else {
    // Recursive case: jumlahkan agregat seluruh sub-tree tanpa mengubah node.value.units
    let a = 0;
    let t = 0;
    for (const child of node.children) {
      const r = calculateTreeStockRecursive(child);
      a += r.available;
      t += r.total;
    }
    node.value.aggUnits = a;
    node.value.aggTotal = t;
  }
  return { available: node.value.aggUnits!, total: node.value.aggTotal! };
}

export function buildInventoryTree(
  labs: NamedRecord[],
  categories: NamedRecord[],
  inventory: InventoryRecord[]
): TreeNode<AssetNode> {
  const root: TreeNode<AssetNode> = {
    id: 'school',
    value: { name: 'Laboratorium sekolah', kind: 'school', units: 0, totalUnits: 0 },
    children: [],
  };
  const labNodes = new Map<string, TreeNode<AssetNode>>();
  const categoryNodes = new Map<string, TreeNode<AssetNode>>();
  const names = new Map(categories.map((c) => [c.id, c.name]));

  for (const lab of labs) {
    const node: TreeNode<AssetNode> = {
      id: 'lab:' + lab.id,
      value: { name: lab.name, kind: 'lab', units: 0, totalUnits: 0, href: '/school-map?lab=' + lab.id },
      children: [],
    };
    addTreeChild(root, root.id, node);
    labNodes.set(lab.id, node);
  }

  for (const item of inventory) {
    const lab = labNodes.get(item.laboratory_id);
    if (!lab) continue;
    const key = item.laboratory_id + ':' + item.category_id;
    const catNodeId = 'category:' + key;
    if (!categoryNodes.has(key)) {
      const node: TreeNode<AssetNode> = {
        id: catNodeId,
        value: {
          name: names.get(item.category_id) || 'Kategori belum diketahui',
          kind: 'category',
          units: 0,
          totalUnits: 0,
        },
        children: [],
      };
      addTreeChild(root, lab.id, node);
      categoryNodes.set(key, node);
    }
    addTreeChild(root, catNodeId, {
      id: 'item:' + item.id,
      value: {
        name: item.name,
        kind: 'item',
        units: item.available_stock,
        totalUnits: item.total_stock,
        href: '/inventory/' + item.id,
      },
      children: [],
    });
  }

  calculateTreeStockRecursive(root);
  return root;
}

/**
 * Menyisipkan node item baru ke dalam tree yang sudah ada menggunakan findTree & addTreeChild,
 * lalu menghitung ulang agregasi stok rekursif dari root.
 */
export function insertInventoryNodeToTree(
  root: TreeNode<AssetNode>,
  item: InventoryRecord,
  categoryName?: string
): TreeNode<AssetNode> {
  const labId = 'lab:' + item.laboratory_id;
  const labNode = findTree(root, labId);
  if (!labNode) return root;

  const catKey = item.laboratory_id + ':' + item.category_id;
  const catNodeId = 'category:' + catKey;
  let catNode = findTree(root, catNodeId);

  if (!catNode) {
    catNode = {
      id: catNodeId,
      value: {
        name: categoryName || 'Kategori Baru',
        kind: 'category',
        units: 0,
        totalUnits: 0,
      },
      children: [],
    };
    addTreeChild(root, labNode.id, catNode);
  }

  const itemNodeId = 'item:' + item.id;
  if (!findTree(root, itemNodeId)) {
    addTreeChild(root, catNodeId, {
      id: itemNodeId,
      value: {
        name: item.name,
        kind: 'item',
        units: item.available_stock,
        totalUnits: item.total_stock,
        href: '/inventory/' + item.id,
      },
      children: [],
    });
  }

  calculateTreeStockRecursive(root);
  return root;
}

export function searchHierarchy(root: TreeNode<AssetNode>, query: string) {
  const result: { id: string; name: string; units: number; depth: number; href?: string }[] = [];
  traverseTree(root, (node, depth) => {
    if (node.value.name.toLowerCase().includes(query.trim().toLowerCase())) {
      result.push({
        id: node.id,
        name: node.value.name,
        units: node.value.aggUnits ?? node.value.units,
        depth,
        href: node.value.href,
      });
    }
  });
  return result;
}

export function buildInventoryGraph(
  labs: NamedRecord[],
  categories: NamedRecord[],
  inventory: InventoryRecord[]
) {
  const graph = new Graph<AssetNode>();
  for (const l of labs) {
    graph.addVertex('lab:' + l.id, { name: l.name, kind: 'lab', units: 0, href: '/school-map?lab=' + l.id });
  }
  for (const c of categories) {
    graph.addVertex('category:' + c.id, { name: c.name, kind: 'category', units: 0 });
  }
  for (const i of inventory) {
    graph.addVertex('item:' + i.id, {
      name: i.name,
      kind: 'item',
      units: i.available_stock,
      totalUnits: i.total_stock,
      href: '/inventory/' + i.id,
    });
    if (graph.vertices.has('lab:' + i.laboratory_id)) graph.addEdge('lab:' + i.laboratory_id, 'item:' + i.id);
    if (graph.vertices.has('category:' + i.category_id)) graph.addEdge('item:' + i.id, 'category:' + i.category_id);
  }
  return graph;
}

// ============================================================================
// 4. HELPER HAK AKSES TERPUSAT (RBAC)
// ============================================================================
export type AccessUser = {
  id: string;
  role: string;
  email?: string;
  name?: string;
  class_name?: string;
};

export function isGuruTik(user?: Partial<AccessUser> | null): boolean {
  if (!user) return false;
  const email = String(user.email || '').toLowerCase();
  const info = `${user.class_name || ''} ${user.name || ''}`.toLowerCase();
  return /\.(gurutik|guruinformatika|gurukomputer)@/.test(email) || /\b(tik|informatika|komputer)\b/.test(info);
}

export function isLabManager(user?: Partial<AccessUser> | null): boolean {
  if (!user) return false;
  return user.role === 'admin' || user.role === 'petugas' || (user.role === 'guru' && isGuruTik(user));
}

export function canManageLab(
  user?: AccessUser | null,
  lab?: { laboratory_code?: string | null; name?: string | null; responsible_user_id?: string | null } | null
): boolean {
  if (!user || !lab) return false;
  if (user.role === 'admin') return true;
  if (lab.responsible_user_id && lab.responsible_user_id === user.id) return true;
  const code = String(lab.laboratory_code || '').toUpperCase();
  const name = String(lab.name || '').toLowerCase();
  if (user.role === 'petugas') {
    return /FIS|KIM|BIO|IPA/.test(code) || /fisika|kimia|biologi|ipa/.test(name);
  }
  if (user.role === 'guru') {
    const isLabkom = code.includes('KOM') || name.includes('komputer') || name.includes('labkom');
    return isLabkom && isGuruTik(user);
  }
  return false;
}