/**
 * Binary min-heap priority queue, written from scratch.
 *
 * Stored in a flat array: the children of index i are 2i+1 and 2i+2,
 * and its parent is floor((i-1)/2). The smallest priority is always at index 0.
 *
 *   push     O(log n)  - append, then sift up
 *   pop      O(log n)  - move last to root, then sift down
 *   peek     O(1)
 *
 * Ties are broken by insertion order, so runs are deterministic.
 */
export interface HeapEntry<T> {
  value: T;
  priority: number;
  order: number;
}

export class MinHeap<T> {
  private items: HeapEntry<T>[] = [];
  private counter = 0;

  get size(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  push(value: T, priority: number): void {
    this.items.push({ value, priority, order: this.counter++ });
    this.siftUp(this.items.length - 1);
  }

  peek(): HeapEntry<T> | undefined {
    return this.items[0];
  }

  pop(): HeapEntry<T> | undefined {
    const items = this.items;
    if (items.length === 0) return undefined;
    const top = items[0];
    const last = items.pop()!;
    if (items.length > 0) {
      items[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  /** A copy of the internal array, in heap order. */
  toArray(): HeapEntry<T>[] {
    return this.items.slice();
  }

  /** The first k array slots (the top levels of the tree), for the visualizer. */
  prefix(k: number): HeapEntry<T>[] {
    return this.items.slice(0, k);
  }

  private less(a: HeapEntry<T>, b: HeapEntry<T>): boolean {
    return a.priority < b.priority || (a.priority === b.priority && a.order < b.order);
  }

  private swap(i: number, j: number): void {
    const t = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = t;
  }

  private siftUp(i: number): void {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.less(this.items[i], this.items[parent])) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  private siftDown(i: number): void {
    const n = this.items.length;
    for (;;) {
      const left = 2 * i + 1;
      const right = left + 1;
      let smallest = i;
      if (left < n && this.less(this.items[left], this.items[smallest])) smallest = left;
      if (right < n && this.less(this.items[right], this.items[smallest])) smallest = right;
      if (smallest === i) return;
      this.swap(i, smallest);
      i = smallest;
    }
  }
}
