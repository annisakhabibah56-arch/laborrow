/** Explicit data structures used by LABORROW features. No database emulation. */
export class Stack<T> {
  private values: T[] = [];
  get size() {
    return this.values.length;
  }
  push(value: T) {
    this.values.push(value);
  }
  pop(): T | undefined {
    return this.values.pop();
  }
  peek(): T | undefined {
    return this.values[this.values.length - 1];
  }
  clear() {
    this.values = [];
  }
  toArray() {
    return [...this.values];
  }
}

type QueueNode<T> = { value: T; next: QueueNode<T> | null };

export class Queue<T> {
  private head: QueueNode<T> | null = null;
  private tail: QueueNode<T> | null = null;
  private count = 0;
  get size() {
    return this.count;
  }
  isEmpty() {
    return this.count === 0;
  }
  enqueue(value: T) {
    const node: QueueNode<T> = { value, next: null };
    if (this.tail) this.tail.next = node;
    else this.head = node;
    this.tail = node;
    this.count++;
  }
  dequeue(): T | undefined {
    if (!this.head) return undefined;
    const value = this.head.value;
    this.head = this.head.next;
    if (!this.head) this.tail = null;
    this.count--;
    return value;
  }
  peek(): T | undefined {
    return this.head?.value;
  }
  toArray() {
    const result: T[] = [];
    for (let n = this.head; n; n = n.next) result.push(n.value);
    return result;
  }
}

type ListNode<T> = { key: string; value: T; next: ListNode<T> | null; prev: ListNode<T> | null };

export class DoublyLinkedList<T> {
  private head: ListNode<T> | null = null;
  private tail: ListNode<T> | null = null;
  private cursor: ListNode<T> | null = null;
  private count = 0;
  get size() {
    return this.count;
  }
  private locate(key: string) {
    for (let n = this.head; n; n = n.next) if (n.key === key) return n;
    return null;
  }
  find(key: string) {
    return this.locate(key)?.value;
  }
  append(key: string, value: T) {
    if (this.locate(key)) throw new Error('Duplicate list key');
    const node: ListNode<T> = { key, value, next: null, prev: this.tail };
    if (this.tail) this.tail.next = node;
    else this.head = node;
    this.tail = node;
    this.cursor ||= node;
    this.count++;
  }
  update(key: string, value: T) {
    const node = this.locate(key);
    if (!node) return false;
    node.value = value;
    return true;
  }
  remove(key: string) {
    const node = this.locate(key);
    if (!node) return false;
    if (node.prev) node.prev.next = node.next;
    else this.head = node.next;
    if (node.next) node.next.prev = node.prev;
    else this.tail = node.prev;
    if (this.cursor === node) this.cursor = node.next || this.head;
    this.count--;
    return true;
  }
  current() {
    return this.cursor?.value;
  }
  next() {
    this.cursor = this.cursor?.next || this.head;
    return this.current();
  }
  previous() {
    this.cursor = this.cursor?.prev || this.tail;
    return this.current();
  }
  clear() {
    this.head = this.tail = this.cursor = null;
    this.count = 0;
  }
  toArray() {
    const result: T[] = [];
    for (let n = this.head; n; n = n.next) result.push(n.value);
    return result;
  }
}

export type TreeNode<T> = { id: string; value: T; children: TreeNode<T>[] };

export function findTree<T>(root: TreeNode<T>, id: string): TreeNode<T> | undefined {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findTree(child, id);
    if (found) return found;
  }
  return undefined;
}

export function traverseTree<T>(root: TreeNode<T>, visit: (node: TreeNode<T>, depth: number) => void, depth = 0) {
  visit(root, depth);
  for (const child of root.children) traverseTree(child, visit, depth + 1);
}

export function addTreeChild<T>(root: TreeNode<T>, parent: string, child: TreeNode<T>) {
  if (findTree(root, child.id)) throw new Error('Duplicate tree node');
  const target = findTree(root, parent);
  if (!target) return false;
  target.children.push(child);
  return true;
}

export function removeTreeNode<T>(root: TreeNode<T>, id: string): boolean {
  const index = root.children.findIndex((child) => child.id === id);
  if (index >= 0) {
    root.children.splice(index, 1);
    return true;
  }
  return root.children.some((child) => removeTreeNode(child, id));
}

export function sumTree<T>(root: TreeNode<T>, own: (value: T) => number): number {
  return own(root.value) + root.children.reduce((total, child) => total + sumTree(child, own), 0);
}

export class Graph<T> {
  readonly vertices = new Map<string, T>();
  readonly adjacency = new Map<string, Set<string>>();
  addVertex(id: string, value: T) {
    this.vertices.set(id, value);
    if (!this.adjacency.has(id)) this.adjacency.set(id, new Set());
  }
  addEdge(a: string, b: string) {
    if (!this.vertices.has(a) || !this.vertices.has(b)) throw new Error('Unknown vertex');
    this.adjacency.get(a)!.add(b);
    this.adjacency.get(b)!.add(a);
  }
  removeEdge(a: string, b: string) {
    this.adjacency.get(a)?.delete(b);
    this.adjacency.get(b)?.delete(a);
  }
  removeVertex(id: string) {
    for (const neighbor of this.adjacency.get(id) || []) this.adjacency.get(neighbor)?.delete(id);
    this.adjacency.delete(id);
    this.vertices.delete(id);
  }
  neighbors(id: string) {
    return [...(this.adjacency.get(id) || [])];
  }
  /** Unweighted BFS: returns shortest relationship path, never a physical walking route. */
  shortestPath(start: string, goal: string): string[] {
    if (!this.vertices.has(start) || !this.vertices.has(goal)) return [];
    const queue = new Queue<string>();
    const previous = new Map<string, string | null>([[start, null]]);
    queue.enqueue(start);
    while (queue.size) {
      const current = queue.dequeue()!;
      if (current === goal) {
        const path: string[] = [];
        let node: string | null = goal;
        while (node !== null) {
          path.push(node);
          node = previous.get(node)!;
        }
        return path.reverse();
      }
      for (const next of this.adjacency.get(current)!) {
        if (!previous.has(next)) {
          previous.set(next, current);
          queue.enqueue(next);
        }
      }
    }
    return [];
  }
  breadthFirst(start: string): string[] {
    if (!this.vertices.has(start)) return [];
    const queue = new Queue<string>();
    const seen = new Set([start]);
    const order: string[] = [];
    queue.enqueue(start);
    while (queue.size) {
      const id = queue.dequeue()!;
      order.push(id);
      for (const next of this.adjacency.get(id)!) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.enqueue(next);
        }
      }
    }
    return order;
  }
}