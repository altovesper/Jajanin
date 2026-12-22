import { FULFILLMENT_LABEL, ORDER_STATUS_LABEL, REFUNDED, formatCoins, timelineFor } from "@jajanin/domain";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Check, CircleX } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { warn } from "@/components/haptics";
import { BoothMark, Raised, Section, SheetHeader, StatusTag, useClose } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { nowIso, useStore, wibClock } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

/** What the buyer should do right now, in one sentence. */
const NEXT: Partial<Record<string, string>> = {
  paid: "Booth belum menerima. Selama belum diterima, kamu masih bisa membatalkan.",
  accepted: "Booth sudah menerima pesananmu dan akan segera menyiapkannya.",
  preparing: "Sedang disiapkan. Kamu akan dapat kabar saat siap.",
  ready: "Siap diambil. Tunjukkan kode ambil di booth.",
  awaiting_driver: "Pesanan siap, menunggu driver mengambil di booth.",
  picked_up: "Driver sedang menuju kelasmu.",
  arrived: "Driver sudah di kelasmu. Bacakan kode serah.",
  completed: "Pesanan selesai. Selamat makan.",
  rejected: "Booth menolak pesanan ini. Koinmu sudah kembali utuh.",
  cancelled: "Kamu membatalkan pesanan ini. Koinmu sudah kembali utuh.",
  expired: "Pesanan tidak diterima sampai jam istirahat. Koinmu sudah kembali utuh.",
};

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { db, me, run, showToast, version } = useStore();
  void version;
  const [error, setError] = useState<string | null>(null);
  const order = db.orders({ userId: me.id, role: "buyer" }, { buyerId: me.id }).find((o) => o.id === id);
  if (!order) return null;
  const catalog = db.catalog();
  const booth = catalog.booths.find((b) => b.id === order.boothId)!;
  const slot = catalog.slots.find((s) => s.id === order.breakSlotId)!;
  const point = catalog.points.find((p) => p.id === order.deliveryPointId);
  const steps = timelineFor(order.fulfillment);
  const at = steps.indexOf(order.status);
  const refunded = REFUNDED.has(order.status);
  const total = order.subtotalCoins + order.deliveryFeeCoins;
  const events = db.events([order.id]);
  const when = (s: string) => {
    const e = events.find((x) => x.toStatus === s);
    return e ? wibClock(e.at) : null;
  };
  const showPickup = order.fulfillment === "pickup" && ["paid", "accepted", "preparing", "ready"].includes(order.status);
  const showHandover = order.fulfillment === "delivery" && order.handoverCode && ["awaiting_driver", "picked_up", "arrived"].includes(order.status);

  function cancel() {
    const r = run({ t: "action", actorId: me.id, orderId: order!.id, action: "cancel", at: nowIso() });
    if (!r.ok) {
      warn();
      setError(r.message);
      return;
    }
    showToast(`Dibatalkan. ${formatCoins(total)} kembali ke dompetmu.`);
  }

  return (
    <View className="bg-background flex-1">
      <SheetHeader eyebrow={`${slot.name} · ${FULFILLMENT_LABEL[order.fulfillment]}`} title={booth.name} onClose={close} />
      <ScrollView contentContainerClassName="gap-6 py-4" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View className="gap-3 px-4">
          <View className="flex-row items-center gap-2">
            <StatusTag status={order.status} />
            <Text variant="small">#{order.pickupCode}</Text>
          </View>
          <Text className="font-body-semibold text-[17px] leading-6">{NEXT[order.status]}</Text>
        </View>

        {showPickup || showHandover ? (
          <View className="px-4">
            <Raised tone={order.status === "ready" || order.status === "arrived" ? "sun" : "sheet"} className="items-center gap-1 px-4 py-5">
              <Text variant="label" className="text-ink">
                {showPickup ? "Kode ambil" : "Kode serah untuk driver"}
              </Text>
              <Text className="font-mono-medium text-[44px] leading-[52px] tracking-[8px]" accessibilityLabel={(showPickup ? order.pickupCode : order.handoverCode!).split("").join(" ")}>
                {showPickup ? order.pickupCode : order.handoverCode}
              </Text>
              <Text variant="small" className="text-center">
                {showPickup ? `Tunjukkan di ${booth.location}.` : `Bacakan ke ${order.driverName ?? "driver"} saat pesanan sampai. Jangan dibagikan sebelum makananmu di tangan.`}
              </Text>
            </Raised>
          </View>
        ) : null}

        {!refunded ? (
          <Section title="Perjalanan pesanan">
            <View className="border-ink bg-card rounded-md border-2 px-3.5 py-2">
              {steps.map((s, i) => {
                const done = i <= at;
                const current = i === at;
                return (
                  <View key={s} className="min-h-11 flex-row items-center gap-3">
                    <View
                      className={cn("h-6 w-6 items-center justify-center rounded-sm border-2", done ? "border-ink" : "border-line")}
                      style={{ backgroundColor: current ? color.sun : done ? color.leaf : color.sheet }}
                    >
                      {done && !current ? <Check size={14} color={color.white} strokeWidth={3} /> : null}
                    </View>
                    <Text className={cn("flex-1 text-[15px]", current ? "font-body-bold" : done ? "font-body-medium" : "text-muted-foreground")}>
                      {ORDER_STATUS_LABEL[s]}
                      {s === "picked_up" && order.driverName ? ` · ${order.driverName}` : ""}
                    </Text>
                    <Text variant="small">{when(s) ?? ""}</Text>
                  </View>
                );
              })}
            </View>
          </Section>
        ) : (
          <View className="px-4">
            <View className="border-brick bg-brick-soft flex-row items-center gap-3 rounded-md border-2 px-3.5 py-3">
              <CircleX size={20} color={color.brick} strokeWidth={2.2} />
              <Text className="font-body-semibold text-brick flex-1">
                {formatCoins(total)} dikembalikan{events.at(-1)?.reason ? ` · ${events.at(-1)!.reason}` : ""}
              </Text>
            </View>
          </View>
        )}

        <Section title="Rincian">
          <View className="border-ink bg-card gap-2 rounded-md border-2 p-3.5">
            <View className="flex-row items-center gap-2.5 pb-1">
              <BoothMark icon={booth.icon} kind={booth.kind} size={32} />
              <Text className="font-body-bold flex-1">{booth.name}</Text>
            </View>
            {order.items.map((i, k) => (
              <View key={k} className="flex-row justify-between">
                <Text className="text-[15px]">
                  {i.qty}× {i.name}
                </Text>
                <Text className="text-[15px]">{formatCoins(i.qty * i.priceCoins)}</Text>
              </View>
            ))}
            {order.deliveryFeeCoins ? (
              <View className="flex-row justify-between">
                <Text variant="muted">Ongkir ke {point?.name}</Text>
                <Text variant="muted">{formatCoins(order.deliveryFeeCoins)}</Text>
              </View>
            ) : null}
            <View className="border-line mt-1 flex-row justify-between border-t pt-2">
              <Text className="font-body-bold">Total</Text>
              <Text className="font-display text-[18px]">{formatCoins(total)}</Text>
            </View>
          </View>
        </Section>

        {order.status === "paid" ? (
          <View className="gap-2 px-4">
            {error ? <Text className="text-brick text-[14px]">{error}</Text> : null}
            <Button variant="destructive" icon={CircleX} label="Batalkan pesanan" onPress={cancel} />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
