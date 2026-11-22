import type { ProviderId } from "@music/providers";

/** The name each catalogue answers to in the interface. */
export const providerLabels: Record<ProviderId, string> = {
  audius: "Audius",
  jamendo: "Jamendo",
  deezer: "Deezer",
  itunes: "iTunes",
};

export function providerLabel(provider: ProviderId): string {
  return providerLabels[provider] ?? "Catalogue";
}

/** Preview catalogues stop at 30 seconds; an empty value means full length. */
export function previewLabel(track: { previewSeconds?: number }): string | null {
  return track.previewSeconds ? `${track.previewSeconds}s preview` : null;
}
