import { ACTIVE, formatCoins, formatDate } from "@jajanin/domain";
import { useRouter } from "expo-router";
import { ReceiptText } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { tap } from "@/components/haptics";
import { BoothMark, EmptyState, ScreenHeader, Section, StatusTag } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { DEMO_DAY, useStore, wibClock } from "@/data/store";
import { cn } from "@/lib/utils";

export default function Orders() {
  const router = useRouter();
  const { db, me, version } = useStore();
  void version;
  const catalog = db.catalog();
  const all = db.orders({ userId: me.id, role: "buyer" }, { buyerId: me.id });
  const active = all.filter((o) => ACTIVE.has(o.status));
  const past = all.filter((o) => !ACTIVE.has(o.status)).slice(0, 30);

  const row = (o: (typeof all)[number], i: number) => {
    const booth = catalog.booths.find((b) => b.id === o.boothId)!;
    const slot = catalog.slots.find((s) => s.id === o.breakSlotId)!;
    return (
      <Pressable
        key={o.id}
        accessibilityRole="button"
        onPress={() => {
          tap();
          router.push({ pathname: "/pesanan/[id]", params: { id: o.id } });
        }}
        className={cn("active:bg-accent min-h-[68px] flex-row items-center gap-3 px-3.5 py-3", i > 0 && "border-line border-t")}
      >
        <BoothMark icon={booth.icon} kind={booth.kind} size={40} />
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-2">
            <Text className="font-body-bold shrink text-[15px] leading-5" numberOfLines={1}>
              {booth.name}
            </Text>
            <StatusTag status={o.status} />
          </View>
          <Text variant="small" numberOfLines={1}>
            {o.serviceDate === DEMO_DAY ? slot.name : formatDate(o.serviceDate)} · {wibClock(o.createdAt)} · {o.items.map((x) => `${x.qty}× ${x.name}`).join(", ")}
          </Text>
        </View>
        <Text className="font-display text-[16px]">{formatCoins(o.subtotalCoins + o.deliveryFeeCoins)}</Text>
      </Pressable>
    );
  };

  return (
    <ScrollView contentContainerClassName="gap-6 pb-10">
      <ScreenHeader eyebrow="Riwayat" title="Pesanan" />
      {all.length === 0 ? (
        <View className="px-4">
          <EmptyState icon={ReceiptText} title="Belum pernah pesan" body="Pesananmu muncul di sini, lengkap dengan statusnya." action={<Button label="Pilih booth" onPress={() => router.navigate("/")} />} />
        </View>
      ) : null}
      {active.length ? (
        <Section title="Sedang berjalan" aside={`${active.length}`}>
          <View className="border-ink bg-card overflow-hidden rounded-md border-2">{active.map(row)}</View>
        </Section>
      ) : null}
      {past.length ? (
        <Section title="Sebelumnya">
          <View className="border-ink bg-card overflow-hidden rounded-md border-2">{past.map(row)}</View>
        </Section>
      ) : null}
    </ScrollView>
  );
}
