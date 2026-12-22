import tokens from "../src/tokens.json" with { type: "json" };

export const { colors: night } = tokens.themes["overprint-night"];
export const { colors: pop } = tokens.themes["overprint-pop"];

export function mix(a, b, weight) {
  const values = (s) =>
    s
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16));
  const target = values(b);
  return (
    "#" +
    values(a)
      .map((v, i) =>
        Math.round(v + (target[i] - v) * weight)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

// Terminal tools use ANSI accents as text, including the bright bank.
// Derive brighter inks without treating the saturated chart fills as text.
export const normal = {
  black: mix(night.well, night.edge, 0.55),
  red: night.danger,
  green: night.good,
  yellow: night.yellow,
  blue: night.blue,
  magenta: night.lilac,
  cyan: night.cyan,
  white: mix(night.ink, night.muted, 0.35),
};
export const bright = {
  black: night.edge,
  red: mix(night.danger, night.ink, 0.28),
  green: mix(night.good, night.ink, 0.28),
  yellow: mix(night.yellow, night.ink, 0.28),
  blue: mix(night.blue, night.ink, 0.28),
  magenta: night.primary,
  cyan: mix(night.cyan, night.ink, 0.28),
  white: night.ink,
};

export const ansi = [...Object.values(normal), ...Object.values(bright)];
