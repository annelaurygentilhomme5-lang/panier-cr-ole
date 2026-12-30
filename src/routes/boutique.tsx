import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus } from "lucide-react";
import { type PointerEvent, useRef, useState } from "react";

import { Stage, useSize } from "@/components/boutique/Stage";
import { addToBasket, type BasketItem, type Origin, removeFromBasket, useBasket } from "@/lib/panier";
import { basketArt, stickers } from "@/lib/visuels";
import { BRAND, formatAmount, orderTotal, type Product, products } from "../../expo/lib/commande";

export const Route = createFileRoute("/boutique")({
  head: () => ({
    meta: [
      { title: `Le supermarché — ${BRAND}` },
      {
        name: "description",
        content:
          "Flower Pencil Drawing, Barbie Lashes, Gou Peyi M Café, Bananito Chips : touchez un produit pour le mettre dans votre panier.",
      },
      { property: "og:title", content: `Le supermarché — ${BRAND}` },
      {
        property: "og:description",
        content: "Touchez ou glissez un produit dans le panier, puis envoyez votre commande sur WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopScreen,
});

type Rect = { x: number; y: number; width: number; height: number };
type Drag = { index: number; dx: number; dy: number };

const COUNTER_HEIGHT = 64;
const RAIL = 80;
const FOOTER = 88;
const GAP = 12;
const SIDE = 16;
const DRAG_STARTS_AT = 8;

/** Splits the screen between two shelves and the basket standing in the middle of them. */
function measureShop(width: number, height: number) {
  const free = height - COUNTER_HEIGHT - FOOTER - 2 * RAIL - 2 * GAP;
  const sticker = Math.min(Math.max(free * 0.24, 64), 140);
  const topRail = COUNTER_HEIGHT + sticker;
  const secondSticker = height - FOOTER - RAIL - sticker;
  const middle = secondSticker - topRail - RAIL;
  const basketWidth = Math.max(Math.min((middle - 2 * GAP) * basketArt.ratio, width - 2 * SIDE), 0);
  const basketHeight = basketWidth / basketArt.ratio;
  const basket: Rect = {
    x: (width - basketWidth) / 2,
    y: topRail + RAIL + (middle - basketHeight) / 2,
    width: basketWidth,
    height: basketHeight,
  };
  const half = (width - 2 * SIDE - GAP) / 2;
  const shelves = products.map((product, i) => ({
    product,
    spot: {
      x: SIDE + (i % 2) * (half + GAP) + (half - sticker * 1.3) / 2,
      y: i < 2 ? COUNTER_HEIGHT : secondSticker,
      width: sticker * 1.3,
      height: sticker,
    } satisfies Rect,
  }));
  return { basket, shelves, rails: [topRail, secondSticker + sticker] };
}

const inside = (point: Origin, rect: Rect) =>
  point.x > rect.x && point.x < rect.x + rect.width && point.y > rect.y && point.y < rect.y + rect.height;

function ShopScreen() {
  const [stage, size] = useSize();
  const { items, last, quantities } = useBasket();
  const [drag, setDrag] = useState<Drag | null>(null);
  const basketElement = useRef<HTMLDivElement>(null);

  const add = (product: Product, from: Origin) => {
    addToBasket(product.id, from);
    // The basket gives under what lands in it.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    basketElement.current?.animate(
      [
        { transform: "scaleY(1)" },
        { transform: "scaleY(0.93)", offset: 0.2 },
        { transform: "scaleY(1.03)", offset: 0.6 },
        { transform: "scaleY(1)" },
      ],
      { duration: 500, delay: 230 },
    );
  };

  const total = orderTotal(quantities);
  const empty = items.length === 0;
  const shop = size.width > 0 ? measureShop(size.width, size.height) : null;
  const counted =
    products.find((product) => product.id === last && quantities[product.id] > 0) ??
    products.find((product) => quantities[product.id] > 0);
  const dragged = drag ? shop?.shelves[drag.index] : undefined;
  const over = Boolean(
    shop &&
    drag &&
    dragged &&
    inside(
      {
        x: dragged.spot.x + dragged.spot.width / 2 + drag.dx,
        y: dragged.spot.y + dragged.spot.height / 2 + drag.dy,
      },
      shop.basket,
    ),
  );

  return (
    <Stage ref={stage}>
      <h1 className="sr-only">Le supermarché {BRAND}</h1>
      {shop ? (
        <>
          <div
            aria-live="polite"
            style={{ height: COUNTER_HEIGHT, left: SIDE, right: SIDE }}
            className="absolute top-0 flex items-center justify-center"
          >
            {counted ? (
              <p
                key={`${counted.id}-${quantities[counted.id]}`}
                className="motion-safe:animate-pop flex items-baseline justify-center gap-2"
              >
                <span className="text-accent text-[34px] leading-[42px] font-bold">{quantities[counted.id]}</span>
                <span className="text-[20px] leading-[28px] font-semibold">{counted.name}</span>
              </p>
            ) : (
              <p className="text-center text-[20px] leading-[28px] font-semibold">Touchez ou glissez un produit</p>
            )}
          </div>

          {shop.rails.map((y, row) => (
            <div
              key={row}
              style={{ top: y, height: RAIL, paddingInline: SIDE, gap: GAP }}
              className="bg-rail absolute inset-x-0 flex py-[5px]"
            >
              {products.slice(row * 2, row * 2 + 2).map((product) => (
                <PriceTag key={product.id} product={product} quantity={quantities[product.id]} />
              ))}
            </div>
          ))}

          {shop.shelves.map(({ product, spot }, index) => (
            <ShelfSticker
              key={product.id}
              product={product}
              index={index}
              quantity={quantities[product.id]}
              spot={spot}
              basket={shop.basket}
              onDrag={setDrag}
              onAdd={add}
            />
          ))}

          <div
            ref={basketElement}
            style={{
              left: shop.basket.x,
              top: shop.basket.y,
              width: shop.basket.width,
              height: shop.basket.height,
            }}
            className={`absolute origin-bottom transition-transform duration-200 ${over ? "scale-105" : ""}`}
          >
            <BasketPile items={items} basket={shop.basket} />
          </div>

          <div style={{ height: FOOTER }} className="absolute inset-x-0 bottom-0 flex items-center gap-4 px-5 pb-3">
            <div className="min-w-0 flex-1">
              <p className="text-muted-foreground text-[13px] leading-[18px] font-medium">Total estimé</p>
              <p className="text-[26px] leading-[34px] font-bold">
                {formatAmount(total)}
                <span className="text-[15px] font-semibold">{"\u00a0"}HTG</span>
              </p>
            </div>
            {empty ? (
              <button
                type="button"
                disabled
                aria-label="OK, valider ma commande"
                className="bg-secondary text-muted-foreground min-h-[56px] min-w-[148px] shrink-0 rounded-full px-8 text-[22px] leading-[30px] font-bold"
              >
                OK
              </button>
            ) : (
              <Link
                to="/merci"
                aria-label="OK, valider ma commande"
                className="bg-primary text-primary-foreground flex min-h-[56px] min-w-[148px] shrink-0 items-center justify-center rounded-full px-8 text-[22px] leading-[30px] font-bold active:opacity-80"
              >
                OK
              </Link>
            )}
          </div>

          {drag && dragged ? (
            <img
              src={stickers[dragged.product.id]}
              alt=""
              style={{
                left: dragged.spot.x,
                top: dragged.spot.y,
                width: dragged.spot.width,
                height: dragged.spot.height,
                transform: `translate(${drag.dx}px, ${drag.dy}px) rotate(-5deg) scale(1.06)`,
              }}
              className="pointer-events-none absolute z-50 object-contain object-bottom"
            />
          ) : null}
        </>
      ) : null}
    </Stage>
  );
}

type StickerProps = {
  product: Product;
  index: number;
  quantity: number;
  spot: Rect;
  basket: Rect;
  onDrag: (drag: Drag | null) => void;
  onAdd: (product: Product, from: Origin) => void;
};

/** A product standing on its shelf: a tap or a drag drops a copy in the basket, the product stays. */
function ShelfSticker({ product, index, quantity, spot, basket, onDrag, onAdd }: StickerProps) {
  const start = useRef<Origin | null>(null);
  // The release that ends a drag is also a click, which would add the product twice.
  const dragging = useRef(false);
  const center = { x: spot.x + spot.width / 2, y: spot.y + spot.height / 2 };

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    if (!dragging.current && Math.hypot(dx, dy) < DRAG_STARTS_AT) return;
    dragging.current = true;
    onDrag({ index, dx, dy });
  };

  const release = (e: PointerEvent<HTMLButtonElement>, canceled: boolean) => {
    const from = start.current;
    start.current = null;
    if (!from || !dragging.current) return;
    onDrag(null);
    const dropped = { x: center.x + e.clientX - from.x, y: center.y + e.clientY - from.y };
    if (!canceled && inside(dropped, basket)) onAdd(product, dropped);
  };

  return (
    <button
      type="button"
      aria-label={`Ajouter ${product.name}, ${formatAmount(product.price)} gourdes`}
      style={{ left: spot.x, top: spot.y, width: spot.width, height: spot.height }}
      className="group absolute cursor-grab touch-none"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        dragging.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={(e) => release(e, false)}
      onPointerCancel={(e) => release(e, true)}
      onClick={() => {
        if (dragging.current) {
          dragging.current = false;
          return;
        }
        onAdd(product, center);
      }}
    >
      <img
        src={stickers[product.id]}
        alt=""
        draggable={false}
        className="size-full object-contain object-bottom transition-transform duration-150 group-active:scale-90"
      />
      {quantity > 0 ? (
        <span
          key={quantity}
          className="bg-accent text-accent-foreground motion-safe:animate-pop absolute top-0 right-0 flex min-h-[30px] min-w-[30px] items-center justify-center rounded-full px-2 text-[15px] leading-[20px] font-bold"
        >
          <span className="sr-only">Dans le panier : </span>
          {quantity}
        </span>
      ) : null}
    </button>
  );
}

/** The price label clipped to the shelf's edge, with the button that takes one back. */
function PriceTag({ product, quantity }: { product: Product; quantity: number }) {
  return (
    <div className="bg-card text-card-foreground flex min-w-0 flex-1 items-center rounded-xl py-1 pl-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-[17px] font-semibold">{product.name}</p>
        <p className="text-accent text-[17px] leading-[24px] font-bold">{formatAmount(product.price)} HTG</p>
      </div>
      <button
        type="button"
        aria-label={`Retirer un ${product.name}`}
        disabled={quantity === 0}
        onClick={() => removeFromBasket(product.id)}
        className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center active:opacity-60 disabled:cursor-default disabled:opacity-40"
      >
        <span className="bg-secondary text-secondary-foreground flex size-[30px] items-center justify-center rounded-full">
          <Minus aria-hidden className="size-4" strokeWidth={3} />
        </span>
      </button>
    </div>
  );
}

// Where things come to rest in the basket: center as a share of its width and height, and a tilt in degrees.
const SLOTS = [
  { x: 0.42, y: 0.56, tilt: -8 },
  { x: 0.64, y: 0.52, tilt: 10 },
  { x: 0.27, y: 0.47, tilt: 14 },
  { x: 0.54, y: 0.66, tilt: -4 },
  { x: 0.8, y: 0.47, tilt: -14 },
  { x: 0.42, y: 0.4, tilt: 6 },
  { x: 0.6, y: 0.37, tilt: -10 },
  { x: 0.7, y: 0.64, tilt: 8 },
  { x: 0.34, y: 0.67, tilt: 12 },
  { x: 0.22, y: 0.37, tilt: -12 },
  { x: 0.73, y: 0.36, tilt: 16 },
  { x: 0.5, y: 0.3, tilt: 2 },
] as const;

/** The basket with what it holds standing between its back and front wires. */
function BasketPile({ items, basket }: { items: readonly BasketItem[]; basket: Rect }) {
  const size = Math.max(44, basket.width * 0.27);
  // One item per resting place: past that the newest replaces the oldest, and the counters keep the true number.
  const shown = items.slice(-SLOTS.length);
  return (
    <>
      <img src={basketArt.whole} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full object-contain" />
      {shown.map((item) => {
        const slot = SLOTS[item.key % SLOTS.length] ?? SLOTS[0];
        const name = products.find((product) => product.id === item.id)?.name;
        const style: Record<string, string | number> = {
          left: slot.x * basket.width - size / 2,
          top: slot.y * basket.height - size / 2,
          width: size,
          height: size,
          zIndex: Math.round(slot.y * 100),
          transform: `rotate(${slot.tilt}deg)`,
          "--tilt": `${slot.tilt}deg`,
          // Offset, at the start of the fall, between the shelf or the finger and the place in the basket.
          "--dx": `${item.from ? item.from.x - (basket.x + slot.x * basket.width) : 0}px`,
          "--dy": `${item.from ? item.from.y - (basket.y + slot.y * basket.height) : 0}px`,
        };
        return (
          <button
            key={item.key}
            type="button"
            aria-label={`Retirer ${name} du panier`}
            style={style}
            onClick={() => removeFromBasket(item.id, item.key)}
            className={`absolute cursor-pointer active:opacity-70 ${item.from ? "motion-safe:animate-drop" : ""}`}
          >
            <img src={stickers[item.id]} alt="" draggable={false} className="size-full object-contain" />
          </button>
        );
      })}
      <img
        src={basketArt.front}
        alt=""
        draggable={false}
        style={{ zIndex: 200 }}
        className="pointer-events-none absolute inset-0 size-full object-contain"
      />
    </>
  );
}
