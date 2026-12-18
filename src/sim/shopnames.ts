import { shopWords as w } from "../i18n/th";

// Every independent shop gets its own fictional name, derived from its position so a save always
// shows the same names. Franchises (convenience chains) share one name in every branch.
const mix = (a: number) => {
  a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
  a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
  return (a ^ (a >>> 16)) >>> 0;
};
export const nameSpace = w.prefix.length * w.middle.length * (w.suffix.length + 1);
export function shopName(x: number, z: number) {
  const h = mix(mix(x * 73856093) ^ (z * 19349663));
  if (h % 9 === 0) return { name: w.chains[(h >>> 8) % w.chains.length], chain: true };
  const i = mix(h) % nameSpace,
    suffix = Math.floor(i / (w.prefix.length * w.middle.length)),
    rest = i % (w.prefix.length * w.middle.length),
    base = w.prefix[rest % w.prefix.length] + w.middle[Math.floor(rest / w.prefix.length)];
  return { name: suffix ? base + " " + w.suffix[suffix - 1] : base, chain: false };
}
