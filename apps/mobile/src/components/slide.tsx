import { ChevronsRight } from "lucide-react-native";
import { useState } from "react";
import { type LayoutChangeEvent, Platform, Pressable, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { success, tap } from "@/components/haptics";
import { Text } from "@/components/ui/text";
import { color } from "@/theme";

const KNOB = 52;

/**
 * Slide to pay. Paying moves coins, so it takes a deliberate gesture instead
 * of a tap that a pocket could make. Screen readers and the web get a plain
 * button with the same label.
 */
export function SlideToPay({ label, disabled, onConfirm }: { label: string; disabled?: boolean; onConfirm: () => void }) {
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const max = Math.max(0, width - KNOB - 8);

  const pan = Gesture.Pan()
    .enabled(!disabled && max > 0)
    .onChange((e) => {
      x.value = Math.min(max, Math.max(0, x.value + e.changeX));
    })
    .onEnd(() => {
      if (x.value > max * 0.85) {
        x.value = withTiming(max, { duration: 120 });
        runOnJS(success)();
        runOnJS(onConfirm)();
        x.value = withTiming(0, { duration: 400 });
      } else {
        x.value = withSpring(0, { damping: 18, stiffness: 220 });
      }
    });

  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const hint = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, max * 0.6 || 1], [1, 0]) }));

  if (Platform.OS === "web") {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => {
          tap();
          onConfirm();
        }}
        className="border-ink bg-chili h-[60px] items-center justify-center rounded-md border-2"
        style={{ opacity: disabled ? 0.45 : 1 }}
      >
        <Text className="font-body-bold text-[17px]">{label.replace(/^Geser untuk b/, "B")}</Text>
      </Pressable>
    );
  }

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={() => !disabled && onConfirm()}
      className="border-ink bg-chili h-[60px] justify-center rounded-md border-2"
      style={{ opacity: disabled ? 0.45 : 1 }}
    >
      <Animated.View style={hint} className="absolute left-0 right-0 items-center">
        <Text className="font-body-bold pl-12 text-[16px]">{label}</Text>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[knob, { width: KNOB, height: KNOB, marginLeft: 2 }]} className="border-ink bg-sun items-center justify-center rounded-sm border-2">
          <ChevronsRight size={26} color={color.ink} strokeWidth={2.4} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
