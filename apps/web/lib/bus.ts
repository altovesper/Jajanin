"use client";

import { useEffect, useRef } from "react";

// Mode Demo 3 Layar: each pane talks to the others over BroadcastChannel,
// the same way separate devices would over a socket. Every pane opens its
// own channel, so a message from the buyer pane reaches the booth and
// driver panes (and other tabs) but not itself.

export type DemoMessage =
  | { type: "order.placed"; orderIds: string[]; boothIds: string[]; checkoutId: string }
  | { type: "order.changed"; orderId: string; status: string; by: "buyer" | "booth" | "driver" }
  | { type: "delivery.claimed"; orderId: string }
  | { type: "topup.changed"; topupId: string };

const CHANNEL = "jajanin-demo";

export function useDemoBus(onMessage: (m: DemoMessage) => void) {
  const handler = useRef(onMessage);
  handler.current = onMessage;
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = (e: MessageEvent<DemoMessage>) => handler.current(e.data);
    channel.current = ch;
    return () => {
      ch.close();
      channel.current = null;
    };
  }, []);

  return (m: DemoMessage) => channel.current?.postMessage(m);
}

/** A short two-tone chime, made on the fly, no audio file. Silent until the page has had a click. */
export function chime() {
  if (typeof window === "undefined" || !("AudioContext" in window)) return;
  // Browsers warn when audio starts before any click; stay quiet until then.
  if (!(navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) return;
  try {
    const ctx = new AudioContext();
    const tones: [number, number][] = [
      [880, 0],
      [1320, 0.12],
    ];
    for (const [freq, start] of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + 0.25);
    }
    setTimeout(() => ctx.close().catch(() => {}), 600);
  } catch {
    // Sound is a bonus; the board still highlights the new order.
  }
}
