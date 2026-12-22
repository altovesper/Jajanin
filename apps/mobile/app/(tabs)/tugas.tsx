import { DRIVER_AVAILABILITY_LABEL, formatCoins } from "@jajanin/domain";
import { Bike, Check, MapPin, Package } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, Switch, TextInput, View } from "react-native";
import { success, tap, warn } from "@/components/haptics";
import { BoothMark, EmptyState, Raised, ScreenHeader, Section, StatusTag } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { DEMO_DAY, nowIso, useStore, wibClock } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

export default function Tasks() {
  const { db, me, run, showToast, version } = useStore();
  void version;
  const viewer = { userId: me.id, role: "driver" as const };
  const catalog = db.catalog();
  const driver = db.driver(me.id);
  const mine = db.orders(viewer, { serviceDate: DEMO_DAY, driverId: me.id, statuses: ["awaiting_driver", "picked_up", "arrived"] });
  const open = db.orders(viewer, { serviceDate: DEMO_DAY, awaitingDriverOnly: true }).filter((o) => o.buyerId !== me.id);
  const [error, setError] = useState<string | null>(null);

  function toggle(online: boolean) {
    tap();
    run({ t: "online", driverId: me.id, online, at: nowIso() });
  }

  function claim(orderId: string) {
    setError(null);
    const r = run({ t: "claim", driverId: me.id, orderId, at: nowIso() });
    if (!r.ok) {
      warn();
      setError(r.message);
      return;
    }
    success();
    showToast("Tugas diambil. Ambil pesanannya di booth.");
  }

  return (
    <ScrollView contentContainerClassName="gap-6 pb-10">
      <ScreenHeader eyebrow={`Driver · ${driver.completedCount} antaran selesai`} title="Tugas" />

      <View className="px-4">
        <View className={cn("border-ink flex-row items-center gap-3 rounded-md border-2 px-3.5 py-3", driver.isOnline ? "bg-leaf-soft" : "bg-card")}>
          <Bike size={22} color={driver.isOnline ? color.leafDeep : color.muted} strokeWidth={2.2} />
          <View className="flex-1">
            <Text className="font-body-bold text-[16px]">{driver.isOnline ? DRIVER_AVAILABILITY_LABEL.online : DRIVER_AVAILABILITY_LABEL.offline}</Text>
            <Text variant="small">{driver.isOnline ? "Tugas baru muncul di bawah. Ambil yang searah kelasmu." : "Kamu tidak menerima tugas. Nyalakan saat jam istirahat."}</Text>
          </View>
          <Switch
            value={driver.isOnline}
            onValueChange={toggle}
            accessibilityLabel={DRIVER_AVAILABILITY_LABEL.online}
            trackColor={{ true: color.leaf, false: color.paperDeep }}
            thumbColor={color.sheet}
          />
        </View>
      </View>

      {mine.length ? (
        <Section title="Sedang kamu antar">
          {mine.map((o) => (
            <ActiveTask key={o.id} orderId={o.id} />
          ))}
        </Section>
      ) : null}

      <Section title="Tugas tersedia" aside={`${open.length} menunggu`}>
        {error ? <Text className="text-brick text-[14px]">{error}</Text> : null}
        {open.length === 0 ? (
          <EmptyState icon={Package} title="Belum ada tugas" body="Tugas muncul begitu booth menandai pesanan antar sebagai siap." />
        ) : (
          open.map((o) => {
            const booth = catalog.booths.find((b) => b.id === o.boothId)!;
            const point = catalog.points.find((p) => p.id === o.deliveryPointId);
            return (
              <View key={o.id} className="border-ink bg-card gap-2.5 rounded-md border-2 p-3.5">
                <View className="flex-row items-center gap-3">
                  <BoothMark icon={booth.icon} kind={booth.kind} size={38} />
                  <View className="flex-1">
                    <Text className="font-body-bold text-[15px]" numberOfLines={1}>
                      {booth.name}
                    </Text>
                    <Text variant="small">{booth.location}</Text>
                  </View>
                  <Text className="font-display text-leaf-deep text-[18px]">+{formatCoins(o.deliveryFeeCoins)}</Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <MapPin size={15} color={color.chiliDeep} />
                  <Text className="font-body-semibold text-[14.5px]">{point?.name}</Text>
                  <Text variant="small"> · {o.items.reduce((a, i) => a + i.qty, 0)} item · siap {wibClock(o.updatedAt)}</Text>
                </View>
                <Button size="sm" label="Ambil tugas" disabled={!driver.isOnline} onPress={() => claim(o.id)} />
              </View>
            );
          })
        )}
      </Section>
    </ScrollView>
  );
}

function ActiveTask({ orderId }: { orderId: string }) {
  const { db, me, run, showToast } = useStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [peek, setPeek] = useState(false);
  const o = db.orders({ userId: me.id, role: "driver" }, { driverId: me.id }).find((x) => x.id === orderId);
  if (!o) return null;
  const catalog = db.catalog();
  const booth = catalog.booths.find((b) => b.id === o.boothId)!;
  const point = catalog.points.find((p) => p.id === o.deliveryPointId);
  // On a single phone there is no buyer's screen to read the code from.
  const buyerCode = db.orders({ userId: "", role: "admin" }, {}).find((x) => x.id === o.id)?.handoverCode;

  function act(action: "driver_pickup" | "driver_arrive" | "driver_handover") {
    setError(null);
    const r = run({ t: "action", actorId: me.id, orderId: o!.id, action, at: nowIso(), ...(action === "driver_handover" ? { code } : {}) });
    if (!r.ok) {
      warn();
      setError(r.message);
      return;
    }
    success();
    if (action === "driver_handover") showToast(`Selesai. +${formatCoins(o!.deliveryFeeCoins)} masuk ke dompetmu.`);
  }

  return (
    <Raised offset={3} className="gap-3 p-3.5">
      <View className="flex-row items-center gap-2">
        <StatusTag status={o.status} />
        <Text variant="small">
          {o.buyerName} · {o.buyerClass}
        </Text>
      </View>
      <View className="gap-1.5">
        <Step done={o.status !== "awaiting_driver"} title={`Ambil di ${booth.name}`} note={`${booth.location} · kode #${o.pickupCode}`} />
        <Step done={o.status === "arrived"} title={`Antar ke ${point?.name}`} note={o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")} />
      </View>
      {o.status === "awaiting_driver" ? <Button label="Sudah diambil" onPress={() => act("driver_pickup")} /> : null}
      {o.status === "picked_up" ? <Button label="Sudah tiba" onPress={() => act("driver_arrive")} /> : null}
      {o.status === "arrived" ? (
        <View className="gap-2">
          <Text variant="label">Kode serah dari pembeli</Text>
          <TextInput
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="0000"
            placeholderTextColor={color.faint}
            accessibilityLabel="Kode serah empat angka"
            className="border-ink bg-sheet font-mono-medium h-14 rounded-sm border-2 px-4 text-center text-[26px] tracking-[10px]"
          />
          <Button variant="go" icon={Check} label="Serahkan" disabled={code.length !== 4} onPress={() => act("driver_handover")} />
          <Pressable accessibilityRole="button" onPress={() => { tap(); setPeek(!peek); }} className="min-h-11 justify-center">
            <Text variant="small" className="text-chili-deep">
              {peek && buyerCode ? `Kode di ponsel ${o.buyerName.split(" ")[0]}: ${buyerCode}` : `Lihat kode di ponsel ${o.buyerName.split(" ")[0]}`}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {error ? <Text className="text-brick text-[14px]">{error}</Text> : null}
    </Raised>
  );
}

function Step({ done, title, note }: { done: boolean; title: string; note: string }) {
  return (
    <View className="flex-row gap-2.5">
      <View className="border-ink mt-0.5 h-5 w-5 items-center justify-center rounded-sm border-2" style={{ backgroundColor: done ? color.leaf : color.sheet }}>
        {done ? <Check size={12} color={color.white} strokeWidth={3} /> : null}
      </View>
      <View className="flex-1">
        <Text className="font-body-semibold text-[15px] leading-5">{title}</Text>
        <Text variant="small">{note}</Text>
      </View>
    </View>
  );
}
