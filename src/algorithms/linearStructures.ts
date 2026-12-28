/**
 * Linked-list Queue (FIFO, for BFS) and Stack (LIFO, for DFS).
 * Both give O(1) insert and remove.
 */
interface ListNode<T> {
  value: T;
  next: ListNode<T> | null;
}

export class Queue<T> {
  private head: ListNode<T> | null = null;
  private tail: ListNode<T> | null = null;
  private count = 0;

  get size(): number {
    return this.count;
  }

  isEmpty(): boolean {
    return this.count === 0;
  }

  enqueue(value: T): void {
    const node: ListNode<T> = { value, next: null };
    if (this.tail) this.tail.next = node;
    else this.head = node;
    this.tail = node;
    this.count++;
  }

  dequeue(): T | undefined {
    if (!this.head) return undefined;
    const { value } = this.head;
    this.head = this.head.next;
    if (!this.head) this.tail = null;
    this.count--;
    return value;
  }

  /** Front-to-back copy. */
  toArray(): T[] {
    const out: T[] = [];
    for (let n = this.head; n; n = n.next) out.push(n.value);
    return out;
  }

  /** The first k items from the front, O(k). */
  peek(k: number): T[] {
    const out: T[] = [];
    for (let n = this.head; n && out.length < k; n = n.next) out.push(n.value);
    return out;
  }
}

export class Stack<T> {
  private top: ListNode<T> | null = null;
  private count = 0;

  get size(): number {
    return this.count;
  }

  isEmpty(): boolean {
    return this.count === 0;
  }

  push(value: T): void {
    this.top = { value, next: this.top };
    this.count++;
  }

  pop(): T | undefined {
    if (!this.top) return undefined;
    const { value } = this.top;
    this.top = this.top.next;
    this.count--;
    return value;
  }

  /** Top-to-bottom copy. */
  toArray(): T[] {
    const out: T[] = [];
    for (let n = this.top; n; n = n.next) out.push(n.value);
    return out;
  }

  /** The top k items, O(k). */
  peek(k: number): T[] {
    const out: T[] = [];
    for (let n = this.top; n && out.length < k; n = n.next) out.push(n.value);
    return out;
  }
}
