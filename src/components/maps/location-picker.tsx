import { LocateFixed, MapPinOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { JobMap } from "@/components/maps/job-map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatCoordinates,
  isShortMapsLink,
  isValidCoordinates,
  parseCoordinates,
} from "@/lib/geo";

export type Pin = { latitude?: number; longitude?: number };

/**
 * Lets an employer pin the workplace: paste a Google Maps link or
 * "lat, lng", type the numbers, or use the current device position.
 */
export function LocationPicker({
  address,
  value,
  onChange,
}: {
  address: string;
  value: Pin;
  onChange: (pin: Pin) => void;
}) {
  const [paste, setPaste] = useState("");
  const [locating, setLocating] = useState(false);
  const pinned = isValidCoordinates(value.latitude, value.longitude);

  function applyPaste(text: string) {
    setPaste(text);
    if (!text.trim()) return;
    const found = parseCoordinates(text);
    if (found) {
      onChange(found);
      toast.success("Pin set from your link.");
      return;
    }
    if (isShortMapsLink(text)) {
      toast.error(
        "Short Google Maps links hide the coordinates. Open the link, then copy the full address-bar URL or the coordinates.",
      );
    }
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      toast.error("Your browser does not support location.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        onChange({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
        toast.success("Pinned to your current position.");
      },
      () => {
        setLocating(false);
        toast.error("Location permission was denied or unavailable.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-border/70 bg-muted/30 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <Label className="text-[13px] font-semibold">Map pin</Label>
          <p className="text-[11px] text-muted-foreground">
            Optional. Applicants see a map and directions on the job page.
          </p>
        </div>
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 rounded-full text-xs"
            onClick={useMyLocation}
            disabled={locating}
          >
            <LocateFixed className="size-3.5" /> {locating ? "Locating" : "Use my location"}
          </Button>
          {pinned && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 rounded-full text-xs"
              onClick={() => {
                onChange({});
                setPaste("");
              }}
            >
              <MapPinOff className="size-3.5" /> Clear
            </Button>
          )}
        </div>
      </div>

      <Input
        value={paste}
        onChange={(event) => applyPaste(event.target.value)}
        placeholder="Paste a Google Maps link or coordinates, e.g. 14.5995, 120.9842"
        className="h-10 rounded-xl"
        aria-label="Google Maps link or coordinates"
      />

      <div className="grid grid-cols-2 gap-2">
        {(["latitude", "longitude"] as const).map((key) => (
          <div key={key}>
            <Label className="text-[11px] text-muted-foreground capitalize">{key}</Label>
            <Input
              inputMode="decimal"
              value={value[key] ?? ""}
              onChange={(event) => {
                const raw = event.target.value.trim();
                const next = raw === "" ? undefined : Number(raw);
                onChange({
                  ...value,
                  [key]: next !== undefined && Number.isFinite(next) ? next : value[key],
                });
              }}
              className="mt-1 h-9 rounded-lg"
            />
          </div>
        ))}
      </div>

      {(pinned || address.trim().length > 2) && (
        <JobMap
          address={address.trim() || formatCoordinates({ latitude: value.latitude ?? 0, longitude: value.longitude ?? 0 })}
          latitude={value.latitude}
          longitude={value.longitude}
          height={200}
        />
      )}
    </div>
  );
}
