import { useMemo, useSyncExternalStore } from "react";

import { countById, type ProductId, products } from "../../expo/lib/commande";

/** Where on the screen an item starts its fall into the basket. */
export type Origin = { x: number; y: number };

export type BasketItem = { key: number; id: ProductId; from?: Origin };

type Basket = { items: readonly BasketItem[]; last: ProductId | null; ready: boolean };

const STORAGE_KEY = "bonnyandclyde.panier";

// What the server renders and the browser starts from; the visitor's own basket is read after that.
const EMPTY: Basket = { items: [], last: null, ready: false };

let basket = EMPTY;
let nextKey = 0;
const listeners = new Set<() => void>();

/** Reads the basket this visitor left in this browser. It lives nowhere else. */
function load() {
  if (basket.ready) return;
  let ids: ProductId[] = [];
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (Array.isArray(saved)) {
      ids = saved.filter((id): id is ProductId => products.some((product) => product.id === id));
    }
  } catch {
    // Private browsing or a damaged value: start with an empty basket.
  }
  basket = { items: ids.map((id) => ({ key: nextKey++, id })), last: ids.at(-1) ?? null, ready: true };
}

function commit(items: readonly BasketItem[], last: ProductId | null) {
  basket = { items, last, ready: true };
  for (const notify of listeners) notify();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.map((item) => item.id)));
  } catch {
    // The basket still works for this visit.
  }
}

export function addToBasket(id: ProductId, from?: Origin) {
  load();
  const key = nextKey++;
  commit([...basket.items, from ? { key, id, from } : { key, id }], id);
}

/** Takes one unit out: the item touched in the basket, or the latest one of that product. */
export function removeFromBasket(id: ProductId, key?: number) {
  load();
  const index =
    key === undefined
      ? basket.items.findLastIndex((item) => item.id === id)
      : basket.items.findIndex((item) => item.key === key);
  if (index < 0) return;
  commit(
    basket.items.filter((_, i) => i !== index),
    id,
  );
}

export function emptyBasket() {
  commit([], null);
}

export function readBasket() {
  load();
  return basket;
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  // First subscription happens in the browser, after hydration: now the saved basket can show.
  load();
  return () => {
    listeners.delete(notify);
  };
}

const snapshot = () => basket;
const serverSnapshot = () => EMPTY;

/** `ready` is false until the visitor's saved basket has been read. */
export function useBasket() {
  const { items, last, ready } = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const quantities = useMemo(() => countById(items.map((item) => item.id)), [items]);
  return { items, last, quantities, ready };
}
