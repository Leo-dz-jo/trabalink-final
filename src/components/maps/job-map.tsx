import { motion } from "framer-motion";
import { Check, Clipboard, ExternalLink, MapPin, Navigation } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  directionsUrl,
  formatCoordinates,
  isValidCoordinates,
  mapEmbedUrl,
  mapOpenUrl,
  type Coordinates,
} from "@/lib/geo";

/**
 * Embedded Google map for a job's workplace. Uses the pinned coordinates when
 * the employer set them, otherwise searches by the written address.
 */
export function JobMap({
  address,
  latitude,
  longitude,
  height = 260,
}: {
  address: string;
  latitude?: number;
  longitude?: number;
  height?: number;
}) {
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const pinned: Coordinates | undefined = isValidCoordinates(latitude, longitude)
    ? { latitude: latitude as number, longitude: longitude as number }
    : undefined;
  const target = pinned ?? { query: address };

  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
      <div className="relative" style={{ height }}>
        {!loaded && <div className="shimmer absolute inset-0 bg-muted/60" aria-hidden="true" />}
        <iframe
          title={`Map of ${address}`}
          src={mapEmbedUrl(target)}
          loading="lazy"
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-popups"
          onLoad={() => setLoaded(true)}
          className="absolute inset-0 size-full border-0"
        />
        {pinned && (
          <motion.span
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-none absolute top-2 left-2 flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-[10.5px] font-semibold shadow"
          >
            <MapPin className="size-3 text-gold-ink" /> Pinned by employer
          </motion.span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border/60 p-2.5">
        <p className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">
          {pinned ? formatCoordinates(pinned) : address}
        </p>
        {pinned && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 rounded-full text-xs"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(formatCoordinates(pinned));
                setCopied(true);
                toast.success("Coordinates copied.");
                window.setTimeout(() => setCopied(false), 1800);
              } catch {
                toast.error("Your browser blocked clipboard access.");
              }
            }}
          >
            {copied ? <Check className="size-3.5" /> : <Clipboard className="size-3.5" />}
            Copy
          </Button>
        )}
        <Button asChild variant="outline" size="sm" className="h-8 rounded-full text-xs">
          <a href={mapOpenUrl(target)} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3.5" /> Open
          </a>
        </Button>
        <Button asChild size="sm" className="h-8 rounded-full text-xs">
          <a href={directionsUrl(target)} target="_blank" rel="noopener noreferrer">
            <Navigation className="size-3.5" /> Directions
          </a>
        </Button>
      </div>
    </div>
  );
}
