/** Hex color math: mixing, alpha, luminance, contrast, and dark-background luminance clamping. */
const HEX_PATTERN = /^#([0-9a-f]{6})$/i;

function parseHex(hex: string): [number, number, number] {
  const match = HEX_PATTERN.exec(hex);
  if (!match) {
    throw new Error(`Expected a 6-digit hex color, received "${hex}"`);
  }

  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function channelToHex(channel: number): string {
  const clamped = Math.round(Math.max(0, Math.min(255, channel)));
  return clamped.toString(16).padStart(2, '0');
}

function toHex(red: number, green: number, blue: number): string {
  return `#${channelToHex(red)}${channelToHex(green)}${channelToHex(blue)}`.toUpperCase();
}

export function mixHex(from: string, to: string, amount: number): string {
  const t = Math.max(0, Math.min(1, amount));
  const [fromRed, fromGreen, fromBlue] = parseHex(from);
  const [toRed, toGreen, toBlue] = parseHex(to);

  return toHex(
    fromRed + (toRed - fromRed) * t,
    fromGreen + (toGreen - fromGreen) * t,
    fromBlue + (toBlue - fromBlue) * t,
  );
}

export function withAlpha(hex: string, alpha: number): string {
  const [red, green, blue] = parseHex(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${red}, ${green}, ${blue}, ${Number(clamped.toFixed(3))})`;
}

export function relativeLuminance(hex: string): number {
  const channels = parseHex(hex).map((channel) => {
    const normalized = channel / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  });

  return (
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  );
}

export function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

export function ensureLuminousForDarkBackground(
  hex: string,
  minLuminance = 0.38,
): string {
  if (relativeLuminance(hex) >= minLuminance) {
    return hex;
  }

  for (let step = 1; step <= 20; step += 1) {
    const candidate = mixHex(hex, '#FFFFFF', step / 20);
    if (relativeLuminance(candidate) >= minLuminance) {
      return candidate;
    }
  }

  return '#FFFFFF';
}
