import { useEffect, useState } from 'react';
import { isFirebaseEnabled, getFirebaseApp } from './firebase';
import type { CollectionName, Collections } from './types';

type Listener<T> = (items: T[]) => void;

interface Backend {
  subscribe<C extends CollectionName>(c: C, cb: Listener<Collections[C]>): () => void;
  put<C extends CollectionName>(c: C, item: Collections[C]): Promise<void>;
  remove(c: CollectionName, id: string): Promise<void>;
}

/* ---------- Local (demo) backend: localStorage + in-memory pub/sub ---------- */
const PREFIX = 'rt:';
const listeners = new Map<string, Set<Listener<unknown>>>();

function readLocal<T>(c: string): T[] {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + c) ?? '[]') as T[];
  } catch {
    return [];
  }
}
function writeLocal(c: string, items: unknown[]) {
  localStorage.setItem(PREFIX + c, JSON.stringify(items));
  listeners.get(c)?.forEach((l) => l(items));
}

const localBackend: Backend = {
  subscribe(c, cb) {
    const set = listeners.get(c) ?? new Set();
    listeners.set(c, set);
    set.add(cb as Listener<unknown>);
    cb(readLocal(c));
    const onStorage = (e: StorageEvent) => {
      if (e.key === PREFIX + c) cb(readLocal(c));
    };
    window.addEventListener('storage', onStorage);
    return () => {
      set.delete(cb as Listener<unknown>);
      window.removeEventListener('storage', onStorage);
    };
  },
  async put(c, item) {
    const items = readLocal<{ id: string }>(c);
    const i = items.findIndex((x) => x.id === item.id);
    if (i >= 0) items[i] = item;
    else items.push(item);
    writeLocal(c, items);
  },
  async remove(c, id) {
    writeLocal(c, readLocal<{ id: string }>(c).filter((x) => x.id !== id));
  },
};

/* ---------- Firestore backend (lazy-loaded) ---------- */
const firestoreBackend: Backend = {
  subscribe(c, cb) {
    let unsub = () => {};
    let cancelled = false;
    import('firebase/firestore').then(({ getFirestore, collection, onSnapshot }) => {
      if (cancelled) return;
      const db = getFirestore(getFirebaseApp());
      unsub = onSnapshot(
        collection(db, c),
        (snap) => cb(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as never)),
        (err) => {
          console.warn(`[db] sem acesso a "${c}":`, err.code);
          cb([]);
        },
      );
    });
    return () => {
      cancelled = true;
      unsub();
    };
  },
  async put(c, item) {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const clean = JSON.parse(JSON.stringify(item)); // drops undefined fields
    await setDoc(doc(getFirestore(getFirebaseApp()), c, item.id), clean);
  },
  async remove(c, id) {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    await deleteDoc(doc(getFirestore(getFirebaseApp()), c, id));
  },
};

export const db: Backend = isFirebaseEnabled ? firestoreBackend : localBackend;

export function uid(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 20);
}

export function useCollection<C extends CollectionName>(c: C): { items: Collections[C][]; loading: boolean } {
  const [state, setState] = useState<{ items: Collections[C][]; loading: boolean }>({ items: [], loading: true });
  useEffect(() => db.subscribe(c, (items) => setState({ items, loading: false })), [c]);
  return state;
}

/** Local demo only: wipe all data. */
export function resetLocalData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}
