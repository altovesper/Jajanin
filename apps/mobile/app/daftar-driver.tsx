import { useRouter } from "expo-router";
import { Check, Send } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { success, tap } from "@/components/haptics";
import { Section, SheetHeader, useClose } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { nowIso, useStore } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

export default function DriverApplication() {
  const router = useRouter();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { db, me, run, showToast } = useStore();
  const slots = db.catalog().slots;
  const [picked, setPicked] = useState<string[]>([slots[0]!.id]);
  const [motivation, setMotivation] = useState("");
  const [agree, setAgree] = useState(false);
  const ready = picked.length > 0 && motivation.trim().length >= 10 && agree;

  function submit() {
    run({ t: "driver_apply", userId: me.id, slots: picked, motivation: motivation.trim(), at: nowIso() });
    success();
    showToast("Pengajuan terkirim ke admin kantin.");
    close();
  }

  return (
    <View className="bg-background flex-1">
      <SheetHeader eyebrow="Pendaftaran" title="Jadi driver kelas" onClose={close} />
      <ScrollView contentContainerClassName="gap-6 py-4" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        <View className="gap-1 px-4">
          <Text className="font-body-semibold text-[16px] leading-6">Driver mengambil pesanan di booth dan mengantarnya ke kelas saat istirahat. Ongkir 10% dari harga pesanan, minimal 2 koin, langsung masuk ke dompetmu.</Text>
        </View>
        <Section title="Bisa di istirahat">
          <View className="flex-row gap-2.5">
            {slots.map((s) => {
              const on = picked.includes(s.id);
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    tap();
                    setPicked(on ? picked.filter((x) => x !== s.id) : [...picked, s.id]);
                  }}
                  className={cn("min-h-[60px] flex-1 justify-center rounded-md border-2 px-3.5", on ? "border-ink bg-accent" : "border-line bg-card")}
                >
                  <Text className="font-body-bold">{s.name}</Text>
                  <Text variant="small">
                    {s.startsAt.replace(":", ".")}–{s.endsAt.replace(":", ".")}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Section>
        <Section title="Kenapa mau jadi driver?">
          <TextInput
            value={motivation}
            onChangeText={setMotivation}
            multiline
            placeholder="Misalnya: kelasku dekat kantin dan aku biasa keluar duluan saat bel."
            placeholderTextColor={color.faint}
            accessibilityLabel="Alasan jadi driver"
            className="border-ink bg-sheet font-body min-h-[96px] rounded-sm border-2 px-3.5 py-3 text-[16px] leading-6"
            style={{ textAlignVertical: "top" }}
          />
          <Text variant="small">Minimal 10 huruf. Dibaca admin kantin.</Text>
        </Section>
        <View className="gap-3 px-4">
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agree }} onPress={() => { tap(); setAgree(!agree); }} className="min-h-11 flex-row items-center gap-3">
            <View className="border-ink h-6 w-6 items-center justify-center rounded-sm border-2" style={{ backgroundColor: agree ? color.leaf : color.sheet }}>
              {agree ? <Check size={14} color={color.white} strokeWidth={3} /> : null}
            </View>
            <Text className="flex-1 text-[15px]">Aku hanya mengantar di jam istirahat dan tidak keluar kelas saat pelajaran.</Text>
          </Pressable>
          <Button size="lg" icon={Send} label="Kirim pengajuan" disabled={!ready} onPress={submit} />
        </View>
      </ScrollView>
    </View>
  );
}
