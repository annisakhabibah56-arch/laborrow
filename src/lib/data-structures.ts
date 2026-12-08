// src/lib/data-structures.ts
// Implementasi 6 Struktur Data Wajib Proyek LABORROW:
// 1. Stack (Undo / Riwayat Perubahan Data)
// 2. Queue (Antrean Pengajuan Peminjaman FIFO)
// 3. Linked List (Daftar Dinamis Item Inventaris)
// 4. Tree (Hierarki Sekolah -> Gedung -> Laboratorium -> Kategori -> Barang)
// 5. Graph (Peta Ruangan Sekolah & Pencarian Jalur BFS / DFS)
// 6. Recursion (Penelusuran & Kalkulasi Stok Bertingkat pada Tree & Graph)

/* =========================================================================
   1. STACK (LIFO - Last In, First Out)
   ========================================================================= */
export interface UndoSnapshot<T = Record<string, unknown>> {
  actionId: string;
  entityType: 'inventory' | 'schedule' | 'borrowing';
  recordId: string;
  label: string;
  previousData: T;
  timestamp: string;
}
export class UndoStack<T = Record<string, unknown>> {
  private items: UndoSnapshot<T>[] = [];
  private maxCapacity: number;
  constructor(maxCapacity = 20) {
    this.maxCapacity = maxCapacity;
  }
  push(snapshot: UndoSnapshot<T>): void {
    if (this.items.length >= this.maxCapacity) {
      this.items.shift();
    }
    this.items.push(snapshot);
  }
  pop(): UndoSnapshot<T> | undefined {
    return this.items.pop();
  }
  peek(): UndoSnapshot<T> | undefined {
    return this.items[this.items.length - 1];
  }
  isEmpty(): boolean {
    return this.items.length === 0;
  }
  size(): number {
    return this.items.length;
  }
  display(): UndoSnapshot<T>[] {
    return [...this.items].reverse();
  }
}

/* =========================================================================
   2. QUEUE (FIFO - First In, First Out)
   ========================================================================= */
export interface BorrowingRequestItem {
  id: string;
  code: string;
  borrowerName: string;
  itemName: string;
  quantity: number;
  purpose: string;
  createdAt: string;
  status: string;
}
export class BorrowingQueue {
  private queue: BorrowingRequestItem[] = [];
  enqueue(request: BorrowingRequestItem): void {
    this.queue.push(request);
  }
  dequeue(): BorrowingRequestItem | undefined {
    return this.queue.shift();
  }
  peek(): BorrowingRequestItem | undefined {
    return this.queue[0];
  }
  isEmpty(): boolean {
    return this.queue.length === 0;
  }
  size(): number {
    return this.queue.length;
  }
  display(): BorrowingRequestItem[] {
    return [...this.queue];
  }
  static fromPendingBorrowings(rows: BorrowingRequestItem[]): BorrowingQueue {
    const q = new BorrowingQueue();
    const sorted = [...rows]
      .filter((r) => r.status === 'Pending')
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    for (const item of sorted) {
      q.enqueue(item);
    }
    return q;
  }
}

/* =========================================================================
   3. SINGLY LINKED LIST
   ========================================================================= */
export interface InventoryNodeData {
  id: string;
  inventory_code: string;
  name: string;
  laboratory_id: string;
  category_id: string;
  total_stock: number;
  available_stock: number;
  condition_status: string;
}
export class LinkedListNode {
  data: InventoryNodeData;
  next: LinkedListNode | null = null;
  constructor(data: InventoryNodeData) {
    this.data = data;
  }
}
export class InventoryLinkedList {
  head: LinkedListNode | null = null;
  private count = 0;
  insertFirst(data: InventoryNodeData): void {
    const newNode = new LinkedListNode(data);
    newNode.next = this.head;
    this.head = newNode;
    this.count++;
  }
  insertLast(data: InventoryNodeData): void {
    const newNode = new LinkedListNode(data);
    if (!this.head) {
      this.head = newNode;
    } else {
      let current = this.head;
      while (current.next) {
        current = current.next;
      }
      current.next = newNode;
    }
    this.count++;
  }
  deleteById(id: string): boolean {
    if (!this.head) return false;
    if (this.head.data.id === id) {
      this.head = this.head.next;
      this.count--;
      return true;
    }
    let current = this.head;
    while (current.next && current.next.data.id !== id) {
      current = current.next;
    }
    if (current.next) {
      current.next = current.next.next;
      this.count--;
      return true;
    }
    return false;
  }
  search(keyword: string): InventoryNodeData[] {
    const results: InventoryNodeData[] = [];
    const term = keyword.toLowerCase().trim();
    let current = this.head;
    while (current) {
      if (
        current.data.name.toLowerCase().includes(term) ||
        current.data.inventory_code.toLowerCase().includes(term)
      ) {
        results.push(current.data);
      }
      current = current.next;
    }
    return results;
  }
  traversal(): InventoryNodeData[] {
    const list: InventoryNodeData[] = [];
    let current = this.head;
    while (current) {
      list.push(current.data);
      current = current.next;
    }
    return list;
  }
  size(): number {
    return this.count;
  }
}

/* =========================================================================
   4. TREE & 6. RECURSION
   ========================================================================= */
export type FacilityLevel = 'school' | 'building' | 'laboratory' | 'category' | 'item';
export class FacilityTreeNode {
  id: string;
  name: string;
  level: FacilityLevel;
  stockCount: number;
  children: FacilityTreeNode[] = [];
  constructor(id: string, name: string, level: FacilityLevel, stockCount = 0) {
    this.id = id;
    this.name = name;
    this.level = level;
    this.stockCount = stockCount;
  }
  insertChild(child: FacilityTreeNode): void {
    this.children.push(child);
  }
}
export class FacilityTree {
  root: FacilityTreeNode;
  constructor(schoolName = 'LABORROW Smart School') {
    this.root = new FacilityTreeNode('root', schoolName, 'school', 0);
  }
  searchNode(targetId: string, node: FacilityTreeNode = this.root): FacilityTreeNode | null {
    if (node.id === targetId) return node;
    for (const child of node.children) {
      const found = this.searchNode(targetId, child);
      if (found) return found;
    }
    return null;
  }
  recursiveCountAvailableStock(node: FacilityTreeNode = this.root): number {
    if (node.children.length === 0) {
      return node.stockCount;
    }
    let total = node.stockCount;
    for (const child of node.children) {
      total += this.recursiveCountAvailableStock(child);
    }
    return total;
  }
  recursiveTraversal(
    node: FacilityTreeNode = this.root,
    depth = 0,
    acc: Array<{ id: string; name: string; level: FacilityLevel; depth: number; totalAvailable: number }> = []
  ) {
    acc.push({
      id: node.id,
      name: node.name,
      level: node.level,
      depth,
      totalAvailable: this.recursiveCountAvailableStock(node),
    });
    for (const child of node.children) {
      this.recursiveTraversal(child, depth + 1, acc);
    }
    return acc;
  }
  static buildFromSchoolData(
    labs: Array<{ id: string; name: string; building?: string; laboratory_code: string }>,
    categories: Array<{ id: string; name: string }>,
    inventory: InventoryNodeData[]
  ): FacilityTree {
    const tree = new FacilityTree('Fasilitas Laboratorium Sekolah');
    const buildingMap = new Map<string, FacilityTreeNode>();
    for (const lab of labs.filter((l) => l.laboratory_code !== 'SRV')) {
      const bName = lab.building?.trim() || 'Kawasan Laboratorium Utama';
      let bNode = buildingMap.get(bName);
      if (!bNode) {
        bNode = new FacilityTreeNode(`bld-${bName}`, bName, 'building');
        buildingMap.set(bName, bNode);
        tree.root.insertChild(bNode);
      }
      const labNode = new FacilityTreeNode(lab.id, lab.name, 'laboratory');
      bNode.insertChild(labNode);
      const labItems = inventory.filter((i) => i.laboratory_id === lab.id);
      for (const cat of categories) {
        const catItems = labItems.filter((i) => i.category_id === cat.id);
        if (catItems.length === 0) continue;
        const catNode = new FacilityTreeNode(`${lab.id}-${cat.id}`, cat.name, 'category');
        for (const item of catItems) {
          catNode.insertChild(new FacilityTreeNode(item.id, item.name, 'item', Number(item.available_stock || 0)));
        }
        labNode.insertChild(catNode);
      }
    }
    return tree;
  }
}

/* =========================================================================
   5. GRAPH (Adjacency List) & BFS / DFS PATHFINDING
   Fungsi: Merepresentasikan seluruh denah sekolah (Gerbang, Koridor, Lab,
           Fasilitas Umum, dan 36 Kelas) sebagai Vertex & Edge
   Operasi: addVertex, addEdge, bfsShortestPath, dfsReachable
   ========================================================================= */
export interface MapVertex {
  id: string;
  label: string;
  x: number;
  y: number;
  category: 'gate' | 'corridor' | 'lab' | 'classroom' | 'facility';
}
export class SchoolMapGraph {
  vertices: Map<string, MapVertex> = new Map();
  adjacencyList: Map<string, Array<{ to: string; distance: number }>> = new Map();
  addVertex(vertex: MapVertex): void {
    this.vertices.set(vertex.id, vertex);
    if (!this.adjacencyList.has(vertex.id)) {
      this.adjacencyList.set(vertex.id, []);
    }
  }
  addEdge(fromId: string, toId: string, bidirectional = true): void {
    const v1 = this.vertices.get(fromId);
    const v2 = this.vertices.get(toId);
    if (!v1 || !v2) return;
    const dist = Math.round(Math.hypot(v2.x - v1.x, v2.y - v1.y));
    this.adjacencyList.get(fromId)?.push({ to: toId, distance: dist });
    if (bidirectional) {
      this.adjacencyList.get(toId)?.push({ to: fromId, distance: dist });
    }
  }
  bfsShortestPath(startId: string, goalId: string): { path: MapVertex[]; totalDistance: number } | null {
    if (!this.vertices.has(startId) || !this.vertices.has(goalId)) return null;
    if (startId === goalId) {
      return { path: [this.vertices.get(startId)!], totalDistance: 0 };
    }
    const visited = new Set<string>([startId]);
    const queue: string[][] = [[startId]];
    while (queue.length > 0) {
      const currentPath = queue.shift()!;
      const lastNode = currentPath[currentPath.length - 1];
      if (lastNode === goalId) {
        const pathVertices = currentPath.map((id) => this.vertices.get(id)!);
        let totalDistance = 0;
        for (let i = 0; i < pathVertices.length - 1; i++) {
          totalDistance += Math.round(
            Math.hypot(pathVertices[i + 1].x - pathVertices[i].x, pathVertices[i + 1].y - pathVertices[i].y)
          );
        }
        return { path: pathVertices, totalDistance };
      }
      for (const edge of this.adjacencyList.get(lastNode) || []) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          queue.push([...currentPath, edge.to]);
        }
      }
    }
    return null;
  }
  dfsReachable(startId: string, visited = new Set<string>(), result: MapVertex[] = []): MapVertex[] {
    const vertex = this.vertices.get(startId);
    if (!vertex || visited.has(startId)) return result;
    visited.add(startId);
    result.push(vertex);
    for (const edge of this.adjacencyList.get(startId) || []) {
      this.dfsReachable(edge.to, visited, result);
    }
    return result;
  }
}

export function createDefaultSchoolGraph(): SchoolMapGraph {
  const g = new SchoolMapGraph();

  // Simpul Koridor Utama (Jalur Lurus / Orthogonal)
  const corridors: MapVertex[] = [
    { id: 'COR_GATE', label: 'Persimpangan Gerbang Utama', x: 221, y: 279, category: 'corridor' },
    { id: 'COR_NORTH_W', label: 'Koridor Utara Barat', x: 221, y: 212, category: 'corridor' },
    { id: 'COR_NORTH_C', label: 'Koridor Utara (Depan Labkom)', x: 528, y: 212, category: 'corridor' },
    { id: 'COR_NORTH_E', label: 'Koridor Utara Timur', x: 625, y: 212, category: 'corridor' },
    { id: 'COR_MID_NW', label: 'Koridor Tengah (Depan X-9)', x: 221, y: 380, category: 'corridor' },
    { id: 'COR_MID_W', label: 'Koridor Tengah Barat (Depan Aula)', x: 221, y: 550, category: 'corridor' },
    { id: 'COR_MID_SW', label: 'Koridor Tengah Selatan', x: 221, y: 720, category: 'corridor' },
    { id: 'COR_SOUTH_W', label: 'Koridor Selatan (Depan Lab Biologi & Fisika)', x: 221, y: 860, category: 'corridor' },
    { id: 'COR_SOUTH_C', label: 'Koridor Selatan Tengah', x: 335, y: 860, category: 'corridor' },
    { id: 'COR_SOUTH_E', label: 'Koridor Selatan Timur', x: 625, y: 860, category: 'corridor' },
    { id: 'COR_EAST_N', label: 'Koridor Timur Utara', x: 625, y: 420, category: 'corridor' },
    { id: 'COR_EAST_M', label: 'Koridor Timur Tengah', x: 625, y: 620, category: 'corridor' },
    { id: 'COR_CHEM', label: 'Lorong Lab Kimia', x: 335, y: 999, category: 'corridor' },
  ];
  for (const c of corridors) g.addVertex(c);

  // Jaringan Koridor
  g.addEdge('COR_GATE', 'COR_NORTH_W');
  g.addEdge('COR_NORTH_W', 'COR_NORTH_C');
  g.addEdge('COR_NORTH_C', 'COR_NORTH_E');
  g.addEdge('COR_GATE', 'COR_MID_NW');
  g.addEdge('COR_MID_NW', 'COR_MID_W');
  g.addEdge('COR_MID_W', 'COR_MID_SW');
  g.addEdge('COR_MID_SW', 'COR_SOUTH_W');
  g.addEdge('COR_SOUTH_W', 'COR_SOUTH_C');
  g.addEdge('COR_SOUTH_C', 'COR_SOUTH_E');
  g.addEdge('COR_SOUTH_C', 'COR_CHEM');
  g.addEdge('COR_NORTH_E', 'COR_EAST_N');
  g.addEdge('COR_EAST_N', 'COR_EAST_M');
  g.addEdge('COR_EAST_M', 'COR_SOUTH_E');

  // Fasilitas & Ruang Penting
  const facilities: Array<{ vertex: MapVertex; attachTo: string }> = [
    { vertex: { id: 'GERBANG', label: 'Gerbang Utama Sekolah', x: 118, y: 279, category: 'gate' }, attachTo: 'COR_GATE' },
    { vertex: { id: 'MASJID', label: 'Masjid Baiturrahman', x: 125, y: 150, category: 'facility' }, attachTo: 'COR_NORTH_W' },
    { vertex: { id: 'AULA', label: 'Aula Ki Hajar Dewantara', x: 170, y: 445, category: 'facility' }, attachTo: 'COR_MID_W' },
    { vertex: { id: 'PERPUS', label: 'Perpustakaan', x: 486, y: 550, category: 'facility' }, attachTo: 'COR_MID_W' },
    { vertex: { id: 'SERVER', label: 'Ruang Server', x: 528, y: 280, category: 'facility' }, attachTo: 'COR_NORTH_C' },
    { vertex: { id: 'KANTIN', label: 'Kantin / Foodcourt', x: 516, y: 1075, category: 'facility' }, attachTo: 'COR_SOUTH_C' },
  ];
  for (const f of facilities) {
    g.addVertex(f.vertex);
    g.addEdge(f.vertex.id, f.attachTo);
  }

  // 7 Laboratorium
  const labs: Array<{ vertex: MapVertex; attachTo: string }> = [
    { vertex: { id: 'KOM-4', label: 'LABKOM 4', x: 392, y: 280, category: 'lab' }, attachTo: 'COR_NORTH_C' },
    { vertex: { id: 'KOM-3', label: 'LABKOM 3', x: 460, y: 280, category: 'lab' }, attachTo: 'COR_NORTH_C' },
    { vertex: { id: 'KOM-2', label: 'LABKOM 2', x: 596, y: 280, category: 'lab' }, attachTo: 'COR_NORTH_C' },
    { vertex: { id: 'KOM-1', label: 'LABKOM 1', x: 664, y: 280, category: 'lab' }, attachTo: 'COR_NORTH_E' },
    { vertex: { id: 'BIO', label: 'Laboratorium Biologi', x: 124, y: 918, category: 'lab' }, attachTo: 'COR_SOUTH_W' },
    { vertex: { id: 'FIS', label: 'Laboratorium Fisika', x: 272, y: 918, category: 'lab' }, attachTo: 'COR_SOUTH_W' },
    { vertex: { id: 'KIM', label: 'Laboratorium Kimia', x: 272, y: 999, category: 'lab' }, attachTo: 'COR_CHEM' },
  ];
  for (const l of labs) {
    g.addVertex(l.vertex);
    g.addEdge(l.vertex.id, l.attachTo);
  }

  // 36 Ruang Kelas (X, XI, XII)
  const classrooms: Array<{ vertex: MapVertex; attachTo: string }> = [
    { vertex: { id: 'XIIMIPA1', label: 'XII MIPA 1', x: 392, y: 343, category: 'classroom' }, attachTo: 'COR_MID_NW' },
    { vertex: { id: 'XIIMIPA2', label: 'XII MIPA 2', x: 460, y: 343, category: 'classroom' }, attachTo: 'COR_MID_NW' },
    { vertex: { id: 'XIIMIPA3', label: 'XII MIPA 3', x: 596, y: 343, category: 'classroom' }, attachTo: 'COR_EAST_N' },
    { vertex: { id: 'XIIMIPA4', label: 'XII MIPA 4', x: 664, y: 343, category: 'classroom' }, attachTo: 'COR_EAST_N' },
    { vertex: { id: 'XIIMIPA5', label: 'XII MIPA 5', x: 668, y: 429, category: 'classroom' }, attachTo: 'COR_EAST_N' },
    { vertex: { id: 'XIIMIPA6', label: 'XII MIPA 6', x: 668, y: 495, category: 'classroom' }, attachTo: 'COR_EAST_N' },
    { vertex: { id: 'XIIMIPA7', label: 'XII MIPA 7', x: 668, y: 561, category: 'classroom' }, attachTo: 'COR_EAST_M' },
    { vertex: { id: 'XIIMIPA8', label: 'XII MIPA 8', x: 668, y: 627, category: 'classroom' }, attachTo: 'COR_EAST_M' },
    { vertex: { id: 'XIIMIPA9', label: 'XII MIPA 9', x: 574, y: 711, category: 'classroom' }, attachTo: 'COR_EAST_M' },
    { vertex: { id: 'XIIIPS1', label: 'XII IPS 1', x: 668, y: 791, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'XIIIPS2', label: 'XII IPS 2', x: 668, y: 857, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'XIIIPS3', label: 'XII IPS 3', x: 668, y: 923, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'X1', label: 'X - 1', x: 738, y: 619, category: 'classroom' }, attachTo: 'COR_EAST_M' },
    { vertex: { id: 'X2', label: 'X - 2', x: 738, y: 553, category: 'classroom' }, attachTo: 'COR_EAST_M' },
    { vertex: { id: 'X3', label: 'X - 3', x: 738, y: 487, category: 'classroom' }, attachTo: 'COR_EAST_N' },
    { vertex: { id: 'X4', label: 'X - 4', x: 738, y: 421, category: 'classroom' }, attachTo: 'COR_EAST_N' },
    { vertex: { id: 'X5', label: 'X - 5', x: 309, y: 656, category: 'classroom' }, attachTo: 'COR_MID_SW' },
    { vertex: { id: 'X6', label: 'X - 6', x: 309, y: 587, category: 'classroom' }, attachTo: 'COR_MID_W' },
    { vertex: { id: 'X7', label: 'X - 7', x: 309, y: 518, category: 'classroom' }, attachTo: 'COR_MID_W' },
    { vertex: { id: 'X8', label: 'X - 8', x: 309, y: 450, category: 'classroom' }, attachTo: 'COR_MID_NW' },
    { vertex: { id: 'X9', label: 'X - 9', x: 309, y: 380, category: 'classroom' }, attachTo: 'COR_MID_NW' },
    { vertex: { id: 'X10', label: 'X - 10', x: 398, y: 451, category: 'classroom' }, attachTo: 'COR_MID_NW' },
    { vertex: { id: 'X11', label: 'X - 11', x: 486, y: 451, category: 'classroom' }, attachTo: 'COR_MID_NW' },
    { vertex: { id: 'X12', label: 'X - 12', x: 574, y: 451, category: 'classroom' }, attachTo: 'COR_EAST_N' },
    { vertex: { id: 'XI1', label: 'XI - 1', x: 398, y: 805, category: 'classroom' }, attachTo: 'COR_SOUTH_C' },
    { vertex: { id: 'XI2', label: 'XI - 2', x: 486, y: 805, category: 'classroom' }, attachTo: 'COR_SOUTH_C' },
    { vertex: { id: 'XI3', label: 'XI - 3', x: 574, y: 805, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'XI4', label: 'XI - 4', x: 404, y: 909, category: 'classroom' }, attachTo: 'COR_SOUTH_C' },
    { vertex: { id: 'XI5', label: 'XI - 5', x: 492, y: 909, category: 'classroom' }, attachTo: 'COR_SOUTH_C' },
    { vertex: { id: 'XI6', label: 'XI - 6', x: 580, y: 909, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'XI7', label: 'XI - 7', x: 738, y: 783, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'XI8', label: 'XI - 8', x: 738, y: 849, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'XI9', label: 'XI - 9', x: 738, y: 915, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'XI10', label: 'XI - 10', x: 574, y: 970, category: 'classroom' }, attachTo: 'COR_SOUTH_E' },
    { vertex: { id: 'XI11', label: 'XI - 11', x: 486, y: 970, category: 'classroom' }, attachTo: 'COR_SOUTH_C' },
    { vertex: { id: 'XI12', label: 'XI - 12', x: 398, y: 970, category: 'classroom' }, attachTo: 'COR_SOUTH_C' },
  ];
  for (const c of classrooms) {
    g.addVertex(c.vertex);
    g.addEdge(c.vertex.id, c.attachTo);
  }

  return g;
}