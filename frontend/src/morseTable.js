/** Same table as backend — client-side encode + animation without /api/encode */
export const MORSE_CODE = {
  A: ".-",
  B: "-...",
  C: "-.-.",
  D: "-..",
  E: ".",
  F: "..-.",
  G: "--.",
  H: "....",
  I: "..",
  J: ".---",
  K: "-.-",
  L: ".-..",
  M: "--",
  N: "-.",
  O: "---",
  P: ".--.",
  Q: "--.-",
  R: ".-.",
  S: "...",
  T: "-",
  U: "..-",
  V: "...-",
  W: ".--",
  X: "-..-",
  Y: "-.--",
  Z: "--..",
  0: "-----",
  1: ".----",
  2: "..---",
  3: "...--",
  4: "....-",
  5: ".....",
  6: "-....",
  7: "--...",
  8: "---..",
  9: "----.",
};

export function encodeLetters(text) {
  const words = text
    .toUpperCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const out = [];
  const skipped = [];
  for (const word of words) {
    const parts = [];
    for (let i = 0; i < word.length; i++) {
      const c = word[i];
      const code = MORSE_CODE[c];
      if (code) parts.push(code);
      else skipped.push(c);
    }
    if (parts.length) out.push(parts.join(" "));
  }
  return { morse: out.join("   "), skipped };
}
