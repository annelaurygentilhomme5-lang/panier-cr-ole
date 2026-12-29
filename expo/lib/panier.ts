import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMemo, useSyncExternalStore } from "react";

import { countById, type ProductId, products } from "./commande";

/** Where on the screen an item starts its fall into the basket. */
export type Origin = { x: number; y: number };

export type BasketItem = { key: number; id: ProductId; from?: Origin };

type Basket = { items: readonly BasketItem[]; last: ProductId | null };

const STORAGE_KEY = "bonnyandclyde.panier";

let basket: Basket = { items: [], last: null };
let nextKey = 0;
const listeners = new Set<() => void>();

function commit(next: Basket) {
  basket = next;
  for (const notify of listeners) notify();
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next.items.map((item) => item.id))).catch(() => {});
}

// A basket started and left is still there at the next launch, unless something was already added meanwhile.
AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    const saved: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(saved) || basket.items.length > 0) return;
    const ids = saved.filter((id): id is ProductId => products.some((product) => product.id === id));
    if (ids.length > 0) {
      commit({ items: ids.map((id) => ({ key: nextKey++, id })), last: ids[ids.length - 1] });
    }
  })
  .catch(() => {});

export function addToBasket(id: ProductId, from?: Origin) {
  commit({ items: [...basket.items, { key: nextKey++, id, from }], last: id });
}

/** Takes one unit out: the item touched in the basket, or the latest one of that product. */
export function removeFromBasket(id: ProductId, key?: number) {
  const index =
    key === undefined
      ? basket.items.findLastIndex((item) => item.id === id)
      : basket.items.findIndex((item) => item.key === key);
  if (index < 0) return;
  commit({ items: basket.items.filter((_, i) => i !== index), last: id });
}

export function emptyBasket() {
  commit({ items: [], last: null });
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

const read = () => basket;

export function useBasket() {
  const { items, last } = useSyncExternalStore(subscribe, read, read);
  const quantities = useMemo(() => countById(items.map((item) => item.id)), [items]);
  return { items, last, quantities };
}
