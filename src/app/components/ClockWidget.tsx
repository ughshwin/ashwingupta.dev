import { chromeCopy } from '../../content/portfolio/chrome';
import { profile } from '../../content/portfolio/profile';
import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";

type Airport = { code: string; lat: number; lng: number };
type LocationStatus = "unavailable" | "available" | "locating";
const LOCATION_PROMPT_KEY = "portfolio-location-requested";

async function locationPermission() {
  try {
    const permission = await navigator.permissions?.query({ name: "geolocation" });
    return permission?.state;
  } catch {
    return undefined;
  }
}

function claimLocationPrompt() {
  try {
    if (sessionStorage.getItem(LOCATION_PROMPT_KEY)) return false;
    sessionStorage.setItem(LOCATION_PROMPT_KEY, "1");
  } catch {
    // A storage restriction should not prevent the browser's permission prompt.
  }
  return true;
}

function nearestAirport(airports: Airport[], latitude: number, longitude: number) {
  const radians = Math.PI / 180;
  const latitudeRadians = latitude * radians;
  let nearestCode: string | undefined;
  let nearestDistance = Infinity;

  for (const airport of airports) {
    const airportLatitude = airport.lat * radians;
    const halfLongitudeDelta = (airport.lng - longitude) * radians / 2;
    // The Haversine term is sufficient to rank great-circle distances.
    const distance = Math.sin((airportLatitude - latitudeRadians) / 2) ** 2
      + Math.cos(latitudeRadians) * Math.cos(airportLatitude) * Math.sin(halfLongitudeDelta) ** 2;
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestCode = airport.code;
    }
  }

  return nearestCode;
}

function useClockTime(timeZone?: string) {
  const [time, setTime] = useState("--:--:--");

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timeZone]);

  return time;
}

function ClockRow({ label, timeZone, locate, locating }: {
  label: string;
  timeZone?: string;
  locate?: () => void;
  locating?: boolean;
}) {
  const time = useClockTime(timeZone);
  const locationLabel = (
    <>
      <MapPin aria-hidden="true" size={12} strokeWidth={1.8} style={{ flexShrink: 0, opacity: 0.7 }} />
      <span style={{ letterSpacing: "0.04em", opacity: 0.75, fontSize: "0.65rem" }}>{label}</span>
    </>
  );
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.45rem",
        lineHeight: 1,
      }}
    >
      {locate ? (
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          aria-label={locating ? label : chromeCopy.runtime.airportLocationLabel}
          title={chromeCopy.runtime.airportLocationLabel}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            minHeight: 24,
            background: "none",
            border: 0,
            padding: 0,
            color: "inherit",
            font: "inherit",
            cursor: locating ? "wait" : "pointer",
            textDecoration: "underline",
            textUnderlineOffset: "0.2em",
          }}
        >
          {locationLabel}
        </button>
      ) : locationLabel}
      <span
        style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "0.03em" }}
      >
        {time}
      </span>
    </div>
  );
}

export function ClockWidget() {
  const [airportCode, setAirportCode] = useState<string>();
  const [status, setStatus] = useState<LocationStatus>("unavailable");
  const pending = useRef(false);
  const locate = useCallback(() => {
    const geolocation = navigator.geolocation;
    if (!geolocation || pending.current) return;

    pending.current = true;
    setStatus("locating");
    const finish = (nextStatus: LocationStatus) => {
      pending.current = false;
      setStatus(nextStatus);
    };

    geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { default: airports } = await import('../../content/portfolio/airports.json');
          setAirportCode(nearestAirport(airports, coords.latitude, coords.longitude));
        } catch {
          // Keep browser-local time available if the airport data cannot load.
        } finally {
          finish("available");
        }
      },
      async error => {
        const denied = error.code === error.PERMISSION_DENIED && await locationPermission() === "denied";
        finish(denied ? "unavailable" : "available");
      },
      { timeout: 6000, maximumAge: 300_000 },
    );
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return;
    setStatus("available");
    let active = true;
    void locationPermission().then(permission => {
      if (!active) return;
      if (permission === "denied") {
        setStatus("unavailable");
      } else if (permission === "granted" || claimLocationPrompt()) {
        locate();
      }
    });
    return () => { active = false; };
  }, [locate]);

  const locationButton = !airportCode && status !== "unavailable";
  const visitorLabel = airportCode ?? (status === "locating"
    ? chromeCopy.runtime.airportLocationPending
    : locationButton ? chromeCopy.runtime.airportLocationAction : chromeCopy.runtime.localClockLabel);

  return (
    <div
      style={{
        position: "fixed",
        bottom: "1.25rem",
        left: "1.25rem",
        zIndex: 49,
        color: "white",
        fontFamily: "'SF Mono', 'Fira Mono', 'Consolas', monospace",
        fontSize: "0.82rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.45rem",
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      <ClockRow label={profile.homeAirport} timeZone={profile.homeTimeZone} />
      <ClockRow label={visitorLabel} locate={locationButton ? locate : undefined} locating={status === "locating"} />
    </div>
  );
}
