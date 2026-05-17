import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Navigation, RefreshCw, ArrowRight } from "lucide-react";
import { FitBounds, pinIcon } from "../utils/mapUtils.js";
import "../styles/RouteMapModal.css";

// The public OSRM demo server caps alternatives at 3.
// Using a higher number causes it to silently return only the main route.
const OSRM            = "https://router.project-osrm.org/route/v1/driving";
const MAX_ALTERNATIVES = 3;

const fmtKm  = (m) => (m / 1000).toFixed(1) + " km";
const fmtMin = (s) => {
    const m = Math.round(s / 60);
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}min`;
};

/**
 * RoutePathPicker
 *
 * Props:
 *   depLat, depLng, destLat, destLng  — endpoint coordinates
 *   value                             — current JSON string (used on re-render)
 *   onChange                          — called with JSON string of [[lng,lat],...] or null
 */
const RoutePathPicker = ({ depLat, depLng, destLat, destLng, value, onChange }) => {
    const [routes,   setRoutes]   = useState([]);
    const [selected, setSelected] = useState(null);
    const [loading,  setLoading]  = useState(true);
    const [error,    setError]    = useState(null);
    const [retryKey, setRetryKey] = useState(0);   // incrementing triggers re-fetch

    const onChangeRef = useRef(onChange);
    useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

    const depPos  = [depLat,  depLng];
    const destPos = [destLat, destLng];

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        setRoutes([]);
        setSelected(null);

        const url =
            `${OSRM}/${depLng},${depLat};${destLng},${destLat}` +
            `?overview=full&geometries=geojson&alternatives=${MAX_ALTERNATIVES}`;

        fetch(url)
            .then(r => r.json())
            .then(data => {
                if (cancelled) return;

                // OSRM returns a `code` field; anything other than "Ok" is an error.
                if (data.code && data.code !== "Ok") {
                    setError(data.message ?? data.code);
                    return;
                }

                const rs = data.routes ?? [];
                if (!rs.length) {
                    setError("Nu s-a putut calcula niciun traseu intre cele doua puncte.");
                    return;
                }

                const bestIdx = rs.reduce(
                    (bi, r, i) => r.distance < rs[bi].distance ? i : bi, 0
                );
                setRoutes(rs);
                setSelected(bestIdx);
                // Delay one tick so onChange isn't called during render
                setTimeout(() => onChangeRef.current(
                    JSON.stringify(rs[bestIdx].geometry.coordinates)
                ), 0);
            })
            .catch(() => {
                if (!cancelled)
                    setError(
                        "Serverul de trasee (OSRM) nu raspunde. " +
                        "Poti reincerca sau continua fara traseu."
                    );
            })
            .finally(() => { if (!cancelled) setLoading(false); });

        return () => { cancelled = true; };
    // retryKey is included so the user can force a re-fetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [depLat, depLng, destLat, destLng, retryKey]);

    const pick = (i) => {
        setSelected(i);
        onChange(JSON.stringify(routes[i].geometry.coordinates));
    };

    const skipPath = () => {
        // Allow the user to proceed without any OSRM path
        onChange(null);
    };

    const activeCoords = selected != null && routes[selected]
        ? routes[selected].geometry.coordinates.map(([lng, lat]) => [lat, lng])
        : null;

    if (loading) return (
        <p className="page-status icon-label">
            <Navigation size={13} /> Se calculeaza traseele...
        </p>
    );

    if (error) return (
        <div className="rpp-error-box">
            <p className="error-msg" style={{ margin: 0 }}>{error}</p>
            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                <button
                    type="button"
                    className="rpp-action-btn"
                    onClick={() => setRetryKey(k => k + 1)}
                >
                    <RefreshCw size={13} /> Reincerca
                </button>
                <button
                    type="button"
                    className="rpp-action-btn rpp-action-btn--ghost"
                    onClick={skipPath}
                >
                    <ArrowRight size={13} /> Continua fara traseu
                </button>
            </div>
        </div>
    );

    if (!routes.length) return null;

    return (
        <div className="route-path-picker">
            <label className="form-label">Alege traseul</label>

            <div className="rpp-options">
                {routes.map((r, i) => (
                    <button
                        key={i}
                        type="button"
                        className={`rpp-option ${selected === i ? "rpp-option--active" : ""}`}
                        onClick={() => pick(i)}
                    >
                        <span className="rpp-label">Traseu {i + 1}</span>
                        <span className="rpp-meta">{fmtKm(r.distance)}&nbsp;&nbsp;{fmtMin(r.duration)}</span>
                    </button>
                ))}
            </div>

            <div className="route-modal-map-wrap">
                <MapContainer center={depPos} zoom={7} className="route-modal-map" style={{ height: 280 }}>
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    {routes.map((r, i) => (
                        <Polyline
                            key={i}
                            positions={r.geometry.coordinates.map(([lng, lat]) => [lat, lng])}
                            pathOptions={{
                                color:   i === selected ? "var(--primary, #6366f1)" : "#555",
                                weight:  i === selected ? 5 : 3,
                                opacity: i === selected ? 0.9 : 0.35,
                            }}
                            eventHandlers={{ click: () => pick(i) }}
                        />
                    ))}
                    <Marker position={depPos}  icon={pinIcon("#6366f1")} />
                    <Marker position={destPos} icon={pinIcon("#e11d48")} />
                    {activeCoords && <FitBounds positions={activeCoords} />}
                </MapContainer>
            </div>
        </div>
    );
};

export default RoutePathPicker;
