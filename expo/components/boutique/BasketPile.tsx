import { Image } from "expo-image";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, ZoomOut } from "react-native-reanimated";

import { products } from "@/lib/commande";
import { useReduceMotion } from "@/lib/motion";
import { type BasketItem, removeFromBasket } from "@/lib/panier";
import { basketArt, stickers } from "@/lib/visuels";
import { tick } from "@/lib/haptics";

export type Rect = { x: number; y: number; width: number; height: number };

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
];

function PiledItem({ item, basket, size }: { item: BasketItem; basket: Rect; size: number }) {
  const slot = SLOTS[item.key % SLOTS.length];
  const reduceMotion = useReduceMotion();
  const left = slot.x * basket.width - size / 2;
  const top = slot.y * basket.height - size / 2;
  // Offset, at the start of the fall, between the shelf or the finger and the place in the basket.
  const dx = item.from ? item.from.x - (basket.x + slot.x * basket.width) : 0;
  const dy = item.from ? item.from.y - (basket.y + slot.y * basket.height) : 0;
  const landed = useSharedValue(item.from && !reduceMotion ? 0 : 1);

  useEffect(() => {
    landed.value = withSpring(1, { duration: 480, dampingRatio: 0.78 });
  }, [landed]);

  const fall = useAnimatedStyle(() => {
    const rest = 1 - landed.value;
    const arc = Math.sin(Math.min(Math.max(landed.value, 0), 1) * Math.PI) * -44;
    return {
      transform: [
        { translateX: dx * rest },
        { translateY: dy * rest + arc },
        { rotate: `${slot.tilt * landed.value}deg` },
        { scale: 1 + 0.45 * Math.max(rest, 0) },
      ],
    };
  });

  const name = products.find((product) => product.id === item.id)?.name;
  return (
    <Animated.View
      exiting={ZoomOut.duration(160)}
      style={{ position: "absolute", left, top, width: size, height: size, zIndex: Math.round(slot.y * 100) }}
    >
      <Animated.View style={[{ width: size, height: size }, fall]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Retirer ${name} du panier`}
          className="flex-1 active:opacity-70"
          onPress={() => {
            tick();
            removeFromBasket(item.id, item.key);
          }}
        >
          <View pointerEvents="none" style={{ flex: 1 }}>
            <Image source={stickers[item.id]} style={{ width: "100%", height: "100%" }} contentFit="contain" />
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

/** The basket with what it holds standing between its back and front wires. */
export function BasketPile({ items, basket }: { items: readonly BasketItem[]; basket: Rect }) {
  const size = Math.max(44, basket.width * 0.27);
  // One item per resting place: past that the newest replaces the oldest, and the counters keep the true number.
  const shown = items.slice(-SLOTS.length);
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image source={basketArt.whole} style={{ width: "100%", height: "100%" }} contentFit="contain" />
      </View>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {shown.map((item) => (
          <PiledItem key={item.key} item={item} basket={basket} size={size} />
        ))}
      </View>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image source={basketArt.front} style={{ width: "100%", height: "100%" }} contentFit="contain" />
      </View>
    </View>
  );
}
