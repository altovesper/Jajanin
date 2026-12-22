import { formatCoins, slotState } from "@jajanin/domain";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, ChevronRight, MapPin, Minus, Plus, ShoppingBag } from "lucide-react-native";
import { Image, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tap } from "@/components/haptics";
import { BoothMark, FoodPhoto, Raised, useClose } from "@/components/kit";
import { Text } from "@/components/ui/text";
import { Backdrop } from "@/components/backdrop";
import { PHOTOS, coverUrl } from "@/data/photos";
import { cartGroups, loadFor } from "@/data/selectors";
import { NOW_MINUTES, useStore } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

export default function BoothScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { db, cart, setQty, version } = useStore();
  void version;
  const catalog = db.catalog();
  const booth = catalog.booths.find((b) => b.id === id);
  if (!booth) return null;
  const menu = catalog.menu.filter((m) => m.boothId === booth.id);
  const cover = coverUrl(booth.photoUrl);
  const groups = cartGroups(db, cart);
  const cartCount = groups.reduce((a, g) => a + g.lines.reduce((x, l) => x + l.qty, 0), 0);
  const cartTotal = groups.reduce((a, g) => a + g.subtotal, 0);
  const tint = booth.kind === "food" ? color.chiliSoft : color.skySoft;

  return (
    <View className="bg-background flex-1">
      <Backdrop />
      <ScrollView contentContainerClassName="pb-32">
        <View className="border-ink border-b-2" style={{ backgroundColor: tint }}>
          <View style={{ height: 196 + insets.top }} className="border-ink border-b-2">
            {cover && PHOTOS[cover] ? (
              <Image source={PHOTOS[cover]} style={{ width: "100%", height: "100%" }} resizeMode="cover" accessibilityIgnoresInvertColors />
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              onPress={() => {
                tap();
                close();
              }}
              className="border-ink bg-card active:bg-secondary absolute left-4 h-11 w-11 items-center justify-center rounded-sm border-2"
              style={{ top: insets.top + 8 }}
            >
              <ChevronLeft size={22} color={color.ink} strokeWidth={2.4} />
            </Pressable>
          </View>
          <View className="px-4 pb-5 pt-4">
          <View className="flex-row items-center gap-3.5">
            <BoothMark icon={booth.icon} kind={booth.kind} size={48} />
            <View className="flex-1 gap-0.5">
              <Text variant="title">{booth.name}</Text>
              <Text variant="small" className="text-ink-soft">
                {booth.tagline}
              </Text>
            </View>
          </View>
          <View className="mt-3 flex-row items-center gap-1.5">
            <MapPin size={14} color={color.inkSoft} />
            <Text variant="small" className="text-ink-soft">
              {booth.location} · {booth.keeperName}
            </Text>
          </View>
          <View className="mt-3 flex-row gap-2">
            {catalog.slots.map((s) => {
              const load = loadFor(db, booth.id, s.id);
              const st = slotState(s, NOW_MINUTES);
              return (
                <View key={s.id} className="border-ink bg-card flex-1 rounded-sm border-2 px-2.5 py-1.5">
                  <Text className="font-body-bold text-[13px] leading-4">{s.name}</Text>
                  <Text className={cn("text-[12px] leading-4", load.level === "full" ? "text-brick" : load.level === "busy" ? "text-chili-deep" : "text-leaf-deep")}>
                    {st.phase === "closed" || st.phase === "over" || st.phase === "serving" ? st.headline : load.label}
                  </Text>
                </View>
              );
            })}
          </View>
          </View>
        </View>

        <View className="gap-3 px-4 pt-5">
          {menu.map((m) => {
            const q = cart[m.id] ?? 0;
            return (
              <View key={m.id} className={cn("border-ink bg-card flex-row gap-3 rounded-md border-2 p-3", !m.isAvailable && "opacity-55")}>
                <FoodPhoto url={m.photoUrl} icon={booth.icon} kind={booth.kind} size={88} />
                <View className="flex-1 justify-between gap-1">
                  <View>
                    <Text className="font-body-bold text-[15.5px] leading-5">{m.name}</Text>
                    <Text variant="small" numberOfLines={2}>
                      {m.description}
                    </Text>
                  </View>
                  <View className="flex-row items-center justify-between">
                    <Text className="font-display text-[17px]">{m.isAvailable ? formatCoins(m.priceCoins) : "Habis hari ini"}</Text>
                    {m.isAvailable ? (
                      q === 0 ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Tambah ${m.name}`}
                          onPress={() => {
                            tap();
                            setQty(m.id, 1);
                          }}
                          className="border-ink bg-sun active:bg-accent h-10 w-10 items-center justify-center rounded-sm border-2"
                        >
                          <Plus size={20} color={color.ink} strokeWidth={2.5} />
                        </Pressable>
                      ) : (
                        <View className="flex-row items-center gap-2">
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Kurangi ${m.name}`}
                            onPress={() => {
                              tap();
                              setQty(m.id, q - 1);
                            }}
                            className="border-ink bg-card h-10 w-10 items-center justify-center rounded-sm border-2"
                          >
                            <Minus size={18} color={color.ink} strokeWidth={2.5} />
                          </Pressable>
                          <Text className="font-display w-6 text-center text-[18px]">{q}</Text>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Tambah ${m.name}`}
                            onPress={() => {
                              tap();
                              setQty(m.id, q + 1);
                            }}
                            className="border-ink bg-sun h-10 w-10 items-center justify-center rounded-sm border-2"
                          >
                            <Plus size={18} color={color.ink} strokeWidth={2.5} />
                          </Pressable>
                        </View>
                      )
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {cartCount > 0 ? (
        <View className="absolute left-4 right-4" style={{ bottom: Math.max(insets.bottom, 12) }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tap();
              router.push("/keranjang");
            }}
          >
            <Raised tone="chili" offset={3} className="flex-row items-center gap-3 px-4 py-3.5">
              <ShoppingBag size={20} color={color.ink} strokeWidth={2.3} />
              <Text className="font-body-bold flex-1 text-[16px]">
                Keranjang · {cartCount} item
              </Text>
              <Text className="font-display text-[18px]">{formatCoins(cartTotal)}</Text>
              <ChevronRight size={20} color={color.ink} strokeWidth={2.4} />
            </Raised>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
