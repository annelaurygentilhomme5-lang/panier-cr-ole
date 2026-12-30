import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { Stage } from "@/components/boutique/Stage";
import { chooseArt, welcomeArt } from "@/lib/visuels";
import { BRAND } from "../../expo/lib/commande";

const BASKET_LEAVES_AFTER = 800;

// No og:image: the pictures are bundled files, and hosting supplies the preview image.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${BRAND} — la boutique en ligne` },
      {
        name: "description",
        content:
          "Prenez votre panier, choisissez vos produits et envoyez votre commande sur WhatsApp. Paiement par MonCash ou Natcash.",
      },
      { property: "og:title", content: `${BRAND} — la boutique en ligne` },
      {
        property: "og:description",
        content: "Prenez votre panier, choisissez vos produits et commandez sur WhatsApp, sans rien installer.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WelcomeScreen,
});

/** Welcome and the choice of the basket: two pictures side by side that follow the finger. */
function WelcomeScreen() {
  const navigate = useNavigate();
  const track = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; onSecond: boolean } | null>(null);
  const leaving = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(0);
  const [taken, setTaken] = useState(false);

  useEffect(
    () => () => {
      if (leaving.current) clearTimeout(leaving.current);
    },
    [],
  );

  const showBasket = () => {
    const element = track.current;
    element?.scrollTo({ left: element.clientWidth, behavior: "smooth" });
  };

  const takeBasket = () => {
    if (leaving.current) return;
    setTaken(true);
    leaving.current = setTimeout(() => void navigate({ to: "/boutique" }), BASKET_LEAVES_AFTER);
  };

  return (
    <Stage>
      <h1 className="sr-only">{BRAND} — la boutique en ligne</h1>
      <div
        ref={track}
        className="scrollbar-none flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
        onScroll={(e) => setPage(e.currentTarget.scrollLeft > e.currentTarget.clientWidth / 2 ? 1 : 0)}
        onTouchStart={(e) => {
          const first = e.touches[0];
          touch.current = first ? { x: first.clientX, onSecond: page === 1 } : null;
        }}
        onTouchEnd={(e) => {
          const last = e.changedTouches[0];
          // The second picture says "Swipe" too: swiping on takes the basket.
          if (touch.current?.onSecond && last && last.clientX - touch.current.x < -48) takeBasket();
          touch.current = null;
        }}
      >
        <section
          aria-hidden={page !== 0}
          className="motion-safe:animate-peek flex h-full w-full shrink-0 snap-start flex-col"
        >
          <div className="flex min-h-0 flex-1 items-center pt-4">
            <img
              src={welcomeArt.title.src}
              alt={`Welcome to ${BRAND}`}
              width={welcomeArt.title.w}
              height={welcomeArt.title.h}
              draggable={false}
              className="h-auto w-full"
            />
          </div>
          <div className="relative">
            <img
              src={welcomeArt.figure.src}
              alt=""
              width={welcomeArt.figure.w}
              height={welcomeArt.figure.h}
              fetchPriority="high"
              draggable={false}
              className="block h-auto w-full"
            />
            <button
              type="button"
              aria-label="Continuer vers le choix du panier"
              tabIndex={page === 0 ? 0 : -1}
              onClick={showBasket}
              className="absolute right-0 bottom-[10%] h-[25%] w-[41%] cursor-pointer rounded-2xl"
            />
          </div>
        </section>

        <section
          aria-hidden={page !== 1}
          className="motion-safe:animate-peek flex h-full w-full shrink-0 snap-start flex-col"
        >
          {/* The basket stands 28% of the width above the figure: the headline keeps clear of it. */}
          <div className="flex min-h-0 flex-1 items-center pt-4 pb-[28%]">
            <img
              src={chooseArt.title.src}
              alt="Prenez votre panier !!"
              width={chooseArt.title.w}
              height={chooseArt.title.h}
              loading="lazy"
              draggable={false}
              className="h-auto w-full"
            />
          </div>
          <div className="relative">
            <img
              src={chooseArt.figure.src}
              alt=""
              width={chooseArt.figure.w}
              height={chooseArt.figure.h}
              loading="lazy"
              draggable={false}
              className="block h-auto w-full"
            />
            <div className={`absolute right-1.5 bottom-[58.8%] w-[67%] ${taken ? "" : "motion-safe:animate-float"}`}>
              <button
                type="button"
                aria-label="Prendre ce panier"
                tabIndex={page === 1 ? 0 : -1}
                onClick={takeBasket}
                className={`block w-full cursor-pointer ${taken ? "motion-safe:animate-take" : ""}`}
              >
                <img
                  src={chooseArt.basket.src}
                  alt=""
                  width={chooseArt.basket.w}
                  height={chooseArt.basket.h}
                  loading="lazy"
                  draggable={false}
                  className="block h-auto w-full"
                />
              </button>
            </div>
            <button
              type="button"
              aria-label="Entrer dans la boutique"
              tabIndex={page === 1 ? 0 : -1}
              onClick={takeBasket}
              className="absolute right-0 bottom-[10%] h-[25%] w-[41%] cursor-pointer rounded-2xl"
            />
          </div>
        </section>
      </div>
    </Stage>
  );
}
