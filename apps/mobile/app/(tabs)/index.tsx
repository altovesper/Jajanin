import { formatCoins, slotState, timelineFor } from "@jajanin/domain";
import { useRouter } from "expo-router";
import { ChevronRight, Clock, Plus, ShoppingBag } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { tap } from "@/components/haptics";
import { BoothMark, FoodPhoto, Raised, ScreenHeader, Section, StatusTag, Steps } from "@/components/kit";
import { Text } from "@/components/ui/text";
import { activeOrders, cartGroups, loadFor, openSlot } from "@/data/selectors";
import { NOW_MINUTES, useStore } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

export default function Home() {
  const router = useRouter();
  const { db, me, version, cart } = useStore();
  void version;
  const catalog = db.catalog();
  const balance = db.balance("user", me.id);
  const slot = openSlot(db);
  const state = slot ? slotState(slot, NOW_MINUTES) : null;
  const active = activeOrders(db, me.id);
  const groups = cartGroups(db, cart);
  const cartCount = groups.reduce((a, g) => a + g.lines.reduce((x, l) => x + l.qty, 0), 0);
  const cartTotal = groups.reduce((a, g) => a + g.subtotal, 0);
  const firstName = me.name.split(" ")[0];

  return (
    <View className="flex-1">
      <ScrollView contentContainerClassName="pb-28 gap-6">
        <ScreenHeader eyebrow={`Hai, ${firstName}`} title="Mau jajan apa?" />

        <View className="gap-3 px-4">
          <Raised tone="sun" className="flex-row items-center justify-between px-4 py-3.5">
            <View>
              <Text variant="label" className="text-ink">
                Koinmu
              </Text>
              <Text className="font-display-heavy text-[32px] leading-9">{formatCoins(balance)}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tap();
                router.push("/isi-ulang");
              }}
              className="border-ink bg-card active:bg-secondary h-11 flex-row items-center gap-1.5 rounded-sm border-2 px-3"
            >
              <Plus size={17} color={color.ink} strokeWidth={2.4} />
              <Text className="font-body-bold text-[15px]">Isi ulang</Text>
            </Pressable>
          </Raised>

          {slot && state ? (
            <View className="border-ink bg-card flex-row items-center gap-3 rounded-md border-2 px-3.5 py-3">
              <Clock size={20} color={color.chiliDeep} strokeWidth={2.2} />
              <View className="flex-1">
                <Text className="font-body-bold text-[15px] leading-5">
                  {slot.name} · {state.headline}
                </Text>
                <Text variant="small">{state.detail}. Pesan sekarang, ambil saat bel.</Text>
              </View>
            </View>
          ) : null}
        </View>

        {active.length > 0 ? (
          <Section title="Sedang berjalan" aside={`${active.length} pesanan`}>
            {active.slice(0, 2).map((o) => {
              const booth = catalog.booths.find((b) => b.id === o.boothId)!;
              const steps = timelineFor(o.fulfillment);
              return (
                <Pressable
                  key={o.id}
                  accessibilityRole="button"
                  onPress={() => {
                    tap();
                    router.push({ pathname: "/pesanan/[id]", params: { id: o.id } });
                  }}
                >
                  <Raised offset={3} className="gap-2.5 p-3.5">
                    <View className="flex-row items-center gap-3">
                      <BoothMark icon={booth.icon} kind={booth.kind} size={40} />
                      <View className="flex-1">
                        <Text className="font-body-bold text-[15px] leading-5" numberOfLines={1}>
                          {booth.name}
                        </Text>
                        <Text variant="small" numberOfLines={1}>
                          {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                        </Text>
                      </View>
                      <StatusTag status={o.status} />
                    </View>
                    <Steps total={steps.length} at={Math.max(0, steps.indexOf(o.status))} />
                  </Raised>
                </Pressable>
              );
            })}
          </Section>
        ) : null}

        <Section title="Makanan" aside={`${catalog.booths.filter((b) => b.kind === "food").length} booth`}>
          <BoothList kind="food" slotId={slot?.id ?? catalog.slots[0]!.id} />
        </Section>
        <Section title="Minuman" aside={`${catalog.booths.filter((b) => b.kind === "drink").length} booth`}>
          <BoothList kind="drink" slotId={slot?.id ?? catalog.slots[0]!.id} />
        </Section>
      </ScrollView>

      {cartCount > 0 ? (
        <View className="absolute bottom-3 left-4 right-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Buka keranjang, ${cartCount} item`}
            onPress={() => {
              tap();
              router.push("/keranjang");
            }}
          >
            <Raised tone="chili" offset={3} className="flex-row items-center gap-3 px-4 py-3">
              <ShoppingBag size={20} color={color.ink} strokeWidth={2.3} />
              <Text className="font-body-bold flex-1 text-[16px]">
                {cartCount} item · {groups.length} booth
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

function BoothList({ kind, slotId }: { kind: "food" | "drink"; slotId: string }) {
  const router = useRouter();
  const { db } = useStore();
  const booths = db.catalog().booths.filter((b) => b.kind === kind);
  return (
    <View className="border-ink bg-card overflow-hidden rounded-md border-2">
      {booths.map((b, i) => {
        const load = loadFor(db, b.id, slotId);
        return (
          <Pressable
            key={b.id}
            accessibilityRole="button"
            onPress={() => {
              tap();
              router.push({ pathname: "/booth/[id]", params: { id: b.id } });
            }}
            className={cn("active:bg-accent min-h-[64px] flex-row items-center gap-3 px-3.5 py-2.5", i > 0 && "border-line border-t")}
          >
            <FoodPhoto url={b.photoUrl} icon={b.icon} kind={b.kind} size={52} />
            <View className="flex-1">
              <Text className="font-body-bold text-[15.5px] leading-5" numberOfLines={1}>
                {b.name}
              </Text>
              <Text variant="small" numberOfLines={1}>
                {b.tagline}
              </Text>
            </View>
            <Text className={cn("font-body-semibold text-[12.5px]", load.level === "full" ? "text-brick" : load.level === "busy" ? "text-chili-deep" : "text-leaf-deep")}>
              {load.level === "busy" ? `${load.left} tersisa` : load.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
