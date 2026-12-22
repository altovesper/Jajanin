import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE, type OrderStatus } from "@jajanin/domain";
import {
  Beef,
  Citrus,
  Coffee,
  Cookie,
  CookingPot,
  CupSoda,
  Drumstick,
  EggFried,
  Fish,
  Flame,
  GlassWater,
  Milk,
  Salad,
  Sandwich,
  Soup,
  Utensils,
  Wheat,
  X,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import type { ComponentType, ReactNode } from "react";
import { Image, Pressable, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { tap } from "@/components/haptics";
import { Text } from "@/components/ui/text";
import { PHOTOS } from "@/data/photos";
import { useStore } from "@/data/store";
import { cn } from "@/lib/utils";
import { TONE, color } from "@/theme";

type IconType = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

/**
 * Card with a 2 px ink edge and the hard offset shadow, Jajanin's signature.
 * React Native shadows blur, so the offset is a second ink box behind.
 */
export function Raised({ children, className, offset = 4, style, tone = "sheet" }: { children: ReactNode; className?: string; offset?: number; style?: ViewStyle; tone?: "sheet" | "sun" | "sunSoft" | "chili" }) {
  const bg = { sheet: "bg-card", sun: "bg-sun", sunSoft: "bg-accent", chili: "bg-chili" }[tone];
  return (
    <View style={[{ marginRight: offset, marginBottom: offset }, style]}>
      <View className="bg-ink absolute rounded-md" style={{ left: offset, top: offset, right: -offset, bottom: -offset }} />
      <View className={cn("border-ink rounded-md border-2", bg, className)}>{children}</View>
    </View>
  );
}

/** Large-title header for the tab screens. */
export function ScreenHeader({ eyebrow, title, right, children }: { eyebrow?: string; title: string; right?: ReactNode; children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-background px-4 pb-3" style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-row items-end justify-between gap-3">
        <View className="shrink gap-1">
          {eyebrow ? <Text variant="eyebrow">{eyebrow}</Text> : null}
          <Text variant="largeTitle" accessibilityRole="header">
            {title}
          </Text>
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Top of a modal sheet: eyebrow, title, square close button. */
export function SheetHeader({ eyebrow, title, onClose }: { eyebrow: string; title: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-background border-ink border-b-2 px-4 pb-3.5" style={{ paddingTop: Math.max(insets.top + 8, 16) }}>
      <View className="flex-row items-start gap-3">
        <View className="flex-1 gap-1">
          <Text variant="eyebrow">{eyebrow}</Text>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup"
          hitSlop={10}
          onPress={() => {
            tap();
            onClose();
          }}
          className="border-ink bg-card active:bg-secondary h-11 w-11 items-center justify-center rounded-sm border-2"
        >
          <X size={20} color={color.ink} strokeWidth={2.4} />
        </Pressable>
      </View>
    </View>
  );
}

export function Section({ title, aside, children, className }: { title: string; aside?: string; children: ReactNode; className?: string }) {
  return (
    <View className={cn("gap-2.5 px-4", className)}>
      <View className="flex-row items-baseline justify-between">
        <Text variant="label">{title}</Text>
        {aside ? <Text variant="small">{aside}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/** Square status tag, same words and colours as the web. No dot, 4 px corners. */
export function StatusTag({ status }: { status: OrderStatus }) {
  const tone = TONE[ORDER_STATUS_TONE[status]];
  return (
    <View className="rounded-sm border-[1.5px] px-1.5" style={{ borderColor: tone.fg, backgroundColor: tone.bg }}>
      <Text className="font-mono-medium text-[10.5px] uppercase leading-[18px] tracking-[0.6px]" style={{ color: tone.fg }}>
        {ORDER_STATUS_LABEL[status]}
      </Text>
    </View>
  );
}

export const BOOTH_ICONS: Record<string, IconType> = {
  flame: Flame,
  soup: Soup,
  "cooking-pot": CookingPot,
  utensils: Utensils,
  drumstick: Drumstick,
  "egg-fried": EggFried,
  salad: Salad,
  fish: Fish,
  sandwich: Sandwich,
  cookie: Cookie,
  wheat: Wheat,
  beef: Beef,
  "cup-soda": CupSoda,
  citrus: Citrus,
  coffee: Coffee,
  milk: Milk,
  "glass-water": GlassWater,
};

/** Square booth mark: chili for food, sky for drinks. Same Lucide icons as the web. */
export function BoothMark({ icon, kind, size = 44, selected }: { icon: string; kind: "food" | "drink"; size?: number; selected?: boolean }) {
  const Icon = BOOTH_ICONS[icon] ?? Utensils;
  return (
    <View
      className="border-ink items-center justify-center rounded-sm border-2"
      style={{ width: size, height: size, backgroundColor: selected ? color.sun : kind === "food" ? color.chiliSoft : color.skySoft }}
    >
      <Icon size={Math.round(size * 0.5)} color={kind === "food" ? color.chiliDeep : color.skyDeep} strokeWidth={2.1} />
    </View>
  );
}

/** The steaming-bowl mark, same geometry as docs/brand/jajanin-mark.svg. */
export function JajaninMark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect x={6} y={6} width={40} height={40} rx={6} fill={color.ink} />
      <Rect x={2} y={2} width={40} height={40} rx={6} fill={color.sun} stroke={color.ink} strokeWidth={3} />
      <Path d="M17.5 12.5c-1.6-1.6 1.6-3.2 0-5M22.5 11.5c-1.6-1.6 1.6-3.2 0-5M27.5 12.5c-1.6-1.6 1.6-3.2 0-5" fill="none" stroke={color.ink} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M11.5 24c0-6.5 4.8-9.5 10.5-9.5s10.5 3 10.5 9.5z" fill={color.sheet} stroke={color.ink} strokeWidth={2.5} strokeLinejoin="round" />
      <Circle cx={18.5} cy={19.6} r={1.9} fill={color.chili} stroke={color.ink} strokeWidth={1.2} />
      <Path d="M24 17.6l3.4 2.6" stroke={color.leaf} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M7.5 24h29c0 7.2-6 12-14.5 12S7.5 31.2 7.5 24z" fill={color.chili} stroke={color.ink} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M12 28.5h20" stroke={color.ink} strokeOpacity={0.35} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: IconType; title: string; body: string; action?: ReactNode }) {
  return (
    <View className="border-ink/30 bg-card/80 items-center gap-2 rounded-md border-2 border-dashed px-6 py-9">
      <Icon size={28} color={color.muted} strokeWidth={1.8} />
      <Text variant="heading" className="text-center">
        {title}
      </Text>
      <Text variant="muted" className="text-center">
        {body}
      </Text>
      {action ? <View className="mt-3">{action}</View> : null}
    </View>
  );
}

/** Thin progress segments for an order's journey, like the web demo. */
export function Steps({ total, at, tone = color.chili }: { total: number; at: number; tone?: string }) {
  return (
    <View className="flex-row gap-[3px]" accessibilityLabel={`Langkah ${at + 1} dari ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} className="h-1.5 flex-1 rounded-[1px]" style={{ backgroundColor: i <= at ? tone : color.paperDeep }} />
      ))}
    </View>
  );
}

/** One-line confirmation above the tab bar. */
export function ToastHost({ bottom }: { bottom: number }) {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <View pointerEvents="none" className="absolute left-4 right-4 z-10" style={{ bottom }} accessibilityLiveRegion="polite">
      <View className="bg-ink rounded-md px-4 py-3">
        <Text className="font-body-semibold text-sheet text-[14.5px] leading-5">{toast}</Text>
      </View>
    </View>
  );
}

/** Back when there is history, otherwise home. A modal opened from a link has no history. */
export function useClose() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace("/"));
}

/** Menu or booth photo with the ink edge; falls back to the booth mark. */
export function FoodPhoto({ url, icon, kind, size, dim, radius = 4 }: { url: string | null; icon: string; kind: "food" | "drink"; size: number; dim?: boolean; radius?: number }) {
  const src = url ? PHOTOS[url] : undefined;
  if (!src) return <BoothMark icon={icon} kind={kind} size={size} />;
  return (
    <View className="border-ink overflow-hidden border-2" style={{ width: size, height: size, borderRadius: radius, opacity: dim ? 0.5 : 1 }}>
      <Image source={src} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
    </View>
  );
}
