import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useRef } from "react";
import { Pressable, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import type { Rect } from "@/components/boutique/BasketPile";
import { Text } from "@/components/ui/Text";
import { formatAmount, type Product } from "@/lib/commande";
import { tempo } from "@/lib/motion";
import type { Origin } from "@/lib/panier";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { stickers } from "@/lib/visuels";

/** The sticker being dragged: which product (-1 for none) and how far it has moved from its shelf. */
export type Drag = { index: SharedValue<number>; x: SharedValue<number>; y: SharedValue<number>; over: SharedValue<boolean> };

type StickerProps = {
  product: Product;
  index: number;
  quantity: number;
  spot: Rect;
  basket: Rect;
  drag: Drag;
  onAdd: (index: number, from: Origin) => void;
};

/** A product standing on its shelf: a tap or a drag drops a copy in the basket, the product stays. */
export function ShelfSticker({ product, index, quantity, spot, basket, drag, onAdd }: StickerProps) {
  const pressed = useSharedValue(1);
  // In a browser the release that ends a drag is also a click, which would add the product twice.
  const dragged = useRef(false);
  const markDragged = (value: boolean) => {
    dragged.current = value;
  };
  const centerX = spot.x + spot.width / 2;
  const centerY = spot.y + spot.height / 2;

  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    activeOffsetY: [-8, 8],
    onBegin: () => {
      scheduleOnRN(markDragged, false);
    },
    onActivate: () => {
      drag.x.value = 0;
      drag.y.value = 0;
      drag.index.value = index;
      scheduleOnRN(markDragged, true);
    },
    onUpdate: (e) => {
      drag.x.value = e.translationX;
      drag.y.value = e.translationY;
      const x = centerX + e.translationX;
      const y = centerY + e.translationY;
      drag.over.value = x > basket.x && x < basket.x + basket.width && y > basket.y && y < basket.y + basket.height;
    },
    onDeactivate: (e) => {
      const dropped = drag.over.value && !e.canceled;
      drag.over.value = false;
      if (dropped) {
        drag.index.value = -1;
        scheduleOnRN(onAdd, index, { x: centerX + drag.x.value, y: centerY + drag.y.value });
        return;
      }
      const home = { duration: tempo.card, dampingRatio: 1 };
      drag.x.value = withSpring(0, home);
      drag.y.value = withSpring(0, home, (finished) => {
        if (finished) drag.index.value = -1;
      });
    },
  });

  const dip = useAnimatedStyle(() => ({ transform: [{ scale: pressed.value }] }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={{ position: "absolute", left: spot.x, top: spot.y, width: spot.width, height: spot.height }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ajouter ${product.name}, ${formatAmount(product.price)} gourdes`}
          accessibilityValue={{ text: `${quantity} dans le panier` }}
          style={{ flex: 1 }}
          onPressIn={() => {
            pressed.value = withSequence(
              withTiming(0.88, { duration: 90 }),
              withSpring(1, { duration: tempo.card, dampingRatio: 0.45 }),
            );
          }}
          onPress={() => {
            if (!dragged.current) onAdd(index, { x: centerX, y: centerY });
          }}
        >
          <Animated.View pointerEvents="none" style={[{ flex: 1 }, dip]}>
            <Image
              source={stickers[product.id]}
              style={{ width: "100%", height: "100%" }}
              contentFit="contain"
              contentPosition="bottom"
            />
          </Animated.View>
        </Pressable>
        {quantity > 0 ? (
          <Animated.View
            key={quantity}
            pointerEvents="none"
            entering={ZoomIn.springify().duration(320).dampingRatio(0.5)}
            style={{ position: "absolute", right: 0, top: 0 }}
          >
            <View className="min-h-[30px] min-w-[30px] items-center justify-center rounded-full bg-accent px-stack">
              <Text maxFontSizeMultiplier={1.3} className="font-display text-[15px] leading-[20px] text-accent-foreground">
                {quantity}
              </Text>
            </View>
          </Animated.View>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

/** The copy that follows the finger, drawn above everything else. */
export function DraggedSticker({ product, index, spot, drag }: Pick<StickerProps, "product" | "index" | "spot" | "drag">) {
  const follow = useAnimatedStyle(() => {
    const active = drag.index.value === index;
    return {
      opacity: active ? 1 : 0,
      transform: [
        { translateX: active ? drag.x.value : 0 },
        { translateY: active ? drag.y.value : 0 },
        { rotate: active ? "-5deg" : "0deg" },
        { scale: active ? 1.06 : 1 },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: spot.x, top: spot.y, width: spot.width, height: spot.height }, follow]}
    >
      <Image
        source={stickers[product.id]}
        style={{ width: "100%", height: "100%" }}
        contentFit="contain"
        contentPosition="bottom"
      />
    </Animated.View>
  );
}

/** The price label clipped to the shelf's edge, with the button that takes one back. */
export function PriceTag({ product, quantity, onRemove }: { product: Product; quantity: number; onRemove: () => void }) {
  const colors = useThemeColors();
  const empty = quantity === 0;
  return (
    <View className="flex-1 flex-row items-center rounded-control bg-card py-inline pl-[10px]">
      <View className="flex-1">
        <Text maxFontSizeMultiplier={1.3} className="font-strong text-[13px] leading-[17px] text-card-foreground">
          {product.name}
        </Text>
        <Text maxFontSizeMultiplier={1.3} className="font-display text-[17px] leading-[24px] text-accent">
          {formatAmount(product.price)} HTG
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Retirer un ${product.name}`}
        accessibilityState={{ disabled: empty }}
        disabled={empty}
        onPress={onRemove}
        className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
      >
        <View className={`h-[30px] w-[30px] items-center justify-center rounded-full bg-secondary ${empty ? "opacity-40" : ""}`}>
          <SymbolView {...symbolProps("minus", { weight: "bold" })} size={16} tintColor={colors.secondaryForeground} />
        </View>
      </Pressable>
    </View>
  );
}
