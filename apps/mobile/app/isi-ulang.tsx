import { TOPUP_AMOUNTS, TOPUP_STATUS_LABEL, formatCoins, formatRupiah } from "@jajanin/domain";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Check, Clock } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Rect } from "react-native-svg";
import { success, tap, warn } from "@/components/haptics";
import { Raised, Section, SheetHeader, useClose } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { nowIso, useStore } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

export default function TopUp() {
  const router = useRouter();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const { db, me, run, showToast, version } = useStore();
  void version;
  const [amount, setAmount] = useState<number>(20);
  const [topupId, setTopupId] = useState<string | null>(params.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const topup = topupId ? db.topups(me.id).find((t) => t.id === topupId) : undefined;

  function create() {
    const r = run({ t: "topup", userId: me.id, amount, at: nowIso() });
    if (!r.ok) {
      warn();
      setError(r.message);
      return;
    }
    setTopupId((r.value as { id: string }).id);
  }

  function paid() {
    const r = run({ t: "topup_paid", topupId: topup!.id, withProof: true, at: nowIso() });
    if (!r.ok) {
      warn();
      setError(r.message);
      return;
    }
    success();
    showToast("Bukti terkirim. Koin masuk setelah admin memvalidasi.");
  }

  return (
    <View className="bg-background flex-1">
      <SheetHeader eyebrow="Dompet" title="Isi ulang koin" onClose={close} />
      <ScrollView contentContainerClassName="gap-6 py-4" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {!topup ? (
          <>
            <Section title="Pilih jumlah" aside="1 koin = Rp1.000">
              <View className="flex-row flex-wrap gap-2.5">
                {TOPUP_AMOUNTS.map((a) => (
                  <Pressable
                    key={a}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: a === amount }}
                    onPress={() => {
                      tap();
                      setAmount(a);
                    }}
                    className={cn("w-[47%] grow gap-0.5 rounded-md border-2 px-3.5 py-3", a === amount ? "border-ink bg-accent" : "border-line bg-card")}
                  >
                    <Text className="font-display text-[22px]">{formatCoins(a)}</Text>
                    <Text variant="small">{formatRupiah(a * 1000)}</Text>
                  </Pressable>
                ))}
              </View>
            </Section>
            <View className="gap-2 px-4">
              {error ? <Text className="text-brick">{error}</Text> : null}
              <Button size="lg" label={`Buat kode bayar ${formatRupiah(amount * 1000)}`} onPress={create} />
              <Text variant="small">Bayar lewat QRIS sekolah, lalu admin kantin memvalidasi bukti bayarmu. Biasanya sebelum bel istirahat.</Text>
            </View>
          </>
        ) : (
          <>
            <View className="items-center gap-3 px-4">
              <Raised className="items-center gap-2 px-6 py-5">
                <Text variant="label">QRIS · Kantin {db.catalog().school.name}</Text>
                <SampleQr seed={topup.referenceCode} />
                <Text className="font-display-heavy text-[28px]">{formatRupiah(topup.amountCoins * 1000)}</Text>
                <Text variant="small">Gambar contoh, tidak bisa dipindai</Text>
              </Raised>
            </View>
            <Section title="Kode referensi">
              <View className="border-ink bg-card flex-row items-center justify-between rounded-md border-2 px-3.5 py-3">
                <Text className="font-mono-medium text-[20px] tracking-[3px]">{topup.referenceCode}</Text>
                <Text variant="small">Tulis di catatan transfer</Text>
              </View>
            </Section>
            <View className="gap-2 px-4">
              {error ? <Text className="text-brick">{error}</Text> : null}
              {topup.status === "awaiting_payment" ? (
                <Button size="lg" variant="go" icon={Check} label="Saya sudah bayar" onPress={paid} />
              ) : (
                <View className="border-ink bg-accent flex-row items-center gap-3 rounded-md border-2 px-3.5 py-3">
                  <Clock size={20} color={color.ink} strokeWidth={2.2} />
                  <View className="flex-1">
                    <Text className="font-body-bold">{TOPUP_STATUS_LABEL[topup.status]}</Text>
                    <Text variant="small">
                      {topup.status === "pending_review" ? "Admin kantin mengecek bukti bayarmu dari konsol web. Koin masuk otomatis setelah disetujui." : topup.status === "approved" ? `${formatCoins(topup.amountCoins)} sudah masuk ke dompetmu.` : (topup.rejectReason ?? "")}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** A QR-looking grid from the reference code. Decorative: it encodes nothing. */
function SampleQr({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const out: [number, number][] = [];
    for (let y = 0; y < 25; y++)
      for (let x = 0; x < 25; x++) {
        const finder = (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
        if (finder) continue;
        h = Math.imul(h ^ (x * 31 + y), 16777619);
        if ((h >>> 28) & 1) out.push([x, y]);
      }
    return out;
  }, [seed]);
  const finder = (x: number, y: number) => (
    <>
      <Rect x={x} y={y} width={7} height={7} fill={color.ink} />
      <Rect x={x + 1} y={y + 1} width={5} height={5} fill={color.sheet} />
      <Rect x={x + 2} y={y + 2} width={3} height={3} fill={color.ink} />
    </>
  );
  return (
    <Svg width={184} height={184} viewBox="-1 -1 27 27">
      <Rect x={-1} y={-1} width={27} height={27} fill={color.sheet} />
      {cells.map(([x, y]) => (
        <Rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={color.ink} />
      ))}
      {finder(0, 0)}
      {finder(18, 0)}
      {finder(0, 18)}
    </Svg>
  );
}
