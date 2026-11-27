export type Coordinates = { latitude: number; longitude: number };

export function isValidCoordinates(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

const PAIR = /(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)/;

/**
 * Pull coordinates out of whatever an employer pastes: "14.5995, 120.9842",
 * a Google Maps URL with `@lat,lng`, `!3dlat!4dlng`, `q=lat,lng` or `ll=`.
 * Short links (maps.app.goo.gl) carry no coordinates and return undefined.
 */
export function parseCoordinates(input: string): Coordinates | undefined {
  const text = input.trim();
  if (!text) return undefined;

  let decoded = text;
  try {
    decoded = decodeURIComponent(text);
  } catch {
    // keep the raw text
  }

  const patterns: RegExp[] = [
    /!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/,
    /@(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/,
    /[?&](?:q|ll|query|destination)=(-?\d{1,3}(?:\.\d+)?)[, +](-?\d{1,3}(?:\.\d+)?)/,
  ];
  for (const pattern of patterns) {
    const match = decoded.match(pattern);
    if (match) {
      const latitude = Number(match[1]);
      const longitude = Number(match[2]);
      if (isValidCoordinates(latitude, longitude)) return { latitude, longitude };
    }
  }

  if (!/^https?:\/\//i.test(decoded)) {
    const match = decoded.match(PAIR);
    if (match) {
      const latitude = Number(match[1]);
      const longitude = Number(match[2]);
      if (isValidCoordinates(latitude, longitude)) return { latitude, longitude };
    }
  }
  return undefined;
}

export function isShortMapsLink(input: string): boolean {
  return /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(input.trim());
}

const round = (value: number) => Number(value.toFixed(6));

export function mapEmbedUrl(target: Coordinates | { query: string }): string {
  const q =
    "query" in target
      ? encodeURIComponent(target.query)
      : `${round(target.latitude)},${round(target.longitude)}`;
  return `https://www.google.com/maps?q=${q}&z=16&output=embed`;
}

export function mapOpenUrl(target: Coordinates | { query: string }): string {
  const q =
    "query" in target
      ? encodeURIComponent(target.query)
      : `${round(target.latitude)},${round(target.longitude)}`;
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function directionsUrl(target: Coordinates | { query: string }): string {
  const q =
    "query" in target
      ? encodeURIComponent(target.query)
      : `${round(target.latitude)},${round(target.longitude)}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

export function formatCoordinates({ latitude, longitude }: Coordinates): string {
  return `${round(latitude)}, ${round(longitude)}`;
}
