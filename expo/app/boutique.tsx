import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BasketPile, type Rect } from "@/components/boutique/BasketPile";
import { DraggedSticker, PriceTag, ShelfSticker } from "@/components/boutique/ShelfProduct";
import { Text } from "@/components/ui/Text";
import { formatAmount, orderTotal, products } from "@/lib/commande";
import { impact, tick } from "@/lib/haptics";
import { addToBasket, type Origin, removeFromBasket, useBasket } from "@/lib/panier";
import { basketArt } from "@/lib/visuels";

const COUNTER_HEIGHT = 64;
const GAP = 12;
const SIDE = 16;

/** Splits the screen between two shelves and the basket standing in the middle of them. */
function measureShop(width: number, height: number, top: number, bottom: number, fontScale: number) {
  const rail = 40 + 40 * Math.min(Math.max(fontScale, 1), 1.3);
  const footer = 76 + Math.max(bottom, GAP);
  const first = top + COUNTER_HEIGHT;
  const free = height - first - footer - 2 * rail - 2 * GAP;
  const sticker = Math.min(Math.max(free * 0.24, 64), 140);
  const topRail = first + sticker;
  const secondSticker = height - footer - rail - sticker;
  const middle = secondSticker - topRail - rail;
  const basketWidth = Math.min((middle - 2 * GAP) * basketArt.ratio, width - 2 * SIDE);
  const basketHeight = basketWidth / basketArt.ratio;
  const basket: Rect = {
    x: (width - basketWidth) / 2,
    y: topRail + rail + (middle - basketHeight) / 2,
    width: basketWidth,
    height: basketHeight,
  };
  const half = (width - 2 * SIDE - GAP) / 2;
  const spots: Rect[] = products.map((_, i) => ({
    x: SIDE + (i % 2) * (half + GAP) + (half - sticker * 1.3) / 2,
    y: i < 2 ? first : secondSticker,
    width: sticker * 1.3,
    height: sticker,
  }));
  return { rail, footer, basket, spots, rails: [topRail, secondSticker + sticker] };
}

export default function ShopScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { items, last, quantities } = useBasket();

  const drag = { index: useSharedValue(-1), x: useSharedValue(0), y: useSharedValue(0), over: useSharedValue(false) };
  const knock = useSharedValue(1);
  const basketStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(drag.over.value ? 1.05 : 1, { duration: 240, dampingRatio: 1 }) }, { scaleY: knock.value }],
  }));

  const add = (index: number, from: Origin) => {
    impact();
    addToBasket(products[index].id, from);
    // The basket gives under what lands in it.
    knock.value = withDelay(
      230,
      withSequence(withTiming(0.93, { duration: 80 }), withSpring(1, { duration: 420, dampingRatio: 0.4 })),
    );
  };

  const total = orderTotal(quantities);
  const empty = items.length === 0;
  const shop = size.width > 0 ? measureShop(size.width, size.height, insets.top, insets.bottom, fontScale) : null;
  const counted = products.find((product) => product.id === last && quantities[product.id] > 0)
    ?? products.find((product) => quantities[product.id] > 0);

  return (
    <View
      className="flex-1 overflow-hidden bg-background"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize({ width, height });
      }}
    >
      {shop ? (
        <>
          <View
            accessibilityLiveRegion="polite"
            style={{ position: "absolute", top: insets.top, left: SIDE, right: SIDE, height: COUNTER_HEIGHT }}
            className="items-center justify-center"
          >
            {counted ? (
              <Animated.View
                key={`${counted.id}-${quantities[counted.id]}`}
                entering={ZoomIn.springify().duration(360).dampingRatio(0.5)}
              >
                <View className="flex-row items-baseline justify-center gap-stack">
                  <Text maxFontSizeMultiplier={1.2} className="font-display text-[34px] leading-[42px] text-accent">
                    {quantities[counted.id]}
                  </Text>
                  <Text maxFontSizeMultiplier={1.2} className="shrink font-strong text-[20px] leading-[28px]">
                    {counted.name}
                  </Text>
                </View>
              </Animated.View>
            ) : (
              <Text maxFontSizeMultiplier={1.2} className="text-center font-strong text-[20px] leading-[28px]">
                Touchez ou glissez un produit
              </Text>
            )}
          </View>

          {shop.rails.map((y, row) => (
            <View
              key={y}
              style={{ position: "absolute", left: 0, right: 0, top: y, height: shop.rail, paddingHorizontal: SIDE, gap: GAP }}
              className="flex-row bg-rail py-[5px]"
            >
              {products.slice(row * 2, row * 2 + 2).map((product) => (
                <PriceTag
                  key={product.id}
                  product={product}
                  quantity={quantities[product.id]}
                  onRemove={() => {
                    tick();
                    removeFromBasket(product.id);
                  }}
                />
              ))}
            </View>
          ))}

          {products.map((product, i) => (
            <ShelfSticker
              key={product.id}
              product={product}
              index={i}
              quantity={quantities[product.id]}
              spot={shop.spots[i]}
              basket={shop.basket}
              drag={drag}
              onAdd={add}
            />
          ))}

          <Animated.View
            pointerEvents="box-none"
            style={[
              {
                position: "absolute",
                left: shop.basket.x,
                top: shop.basket.y,
                width: shop.basket.width,
                height: shop.basket.height,
                transformOrigin: "bottom",
              },
              basketStyle,
            ]}
          >
            <BasketPile items={items} basket={shop.basket} />
          </Animated.View>

          <View
            style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: shop.footer, paddingBottom: Math.max(insets.bottom, GAP) }}
            className="flex-row items-center gap-inset px-margin"
          >
            <View className="flex-1">
              <Text maxFontSizeMultiplier={1.2} className="font-body text-[13px] leading-[18px] text-muted-foreground">
                Total estimé
              </Text>
              <Text maxFontSizeMultiplier={1.2} className="font-display text-[26px] leading-[34px]">
                {formatAmount(total)}
                <Text maxFontSizeMultiplier={1.2} className="font-strong text-[15px]">
                  {"\u00a0"}HTG
                </Text>
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="OK, valider ma commande"
              accessibilityState={{ disabled: empty }}
              disabled={empty}
              onPress={() => router.push("/merci")}
              className={`min-h-[56px] min-w-[148px] items-center justify-center rounded-full px-group active:opacity-80 ${empty ? "bg-secondary" : "bg-primary"}`}
            >
              <Text
                maxFontSizeMultiplier={1.3}
                className={`font-display text-[22px] leading-[30px] ${empty ? "text-muted-foreground" : "text-primary-foreground"}`}
              >
                OK
              </Text>
            </Pressable>
          </View>

          {products.map((product, i) => (
            <DraggedSticker key={product.id} product={product} index={i} spot={shop.spots[i]} drag={drag} />
          ))}
        </>
      ) : null}
    </View>
  );
}
