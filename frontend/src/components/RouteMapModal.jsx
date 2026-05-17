import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { X } from "lucide-react";
import { parsePlace } from "../utils/parsePlace.js";
import { FitBounds, pinIcon } from "../utils/mapUtils.js";
import "../styles/RouteMapModal.css";

const OSRM = "https://router.project-osrm.org/route/v1/driving";

const safeParse = (s) => { try { return JSON.parse(s); } catch { return null; } };

const RouteMapModal = ({ route, onClose }) => {
    const depPos  = route.departure_lat   != null ? [route.departure_lat,   route.departure_lng]   : null;
    const destPos = route.destination_lat != null ? [route.destination_lat, route.destination_lng] : null;

    const storedPath = route.route_path ? (safeParse(route.route_path) ?? []).map(([lng, lat]) => [lat, lng]) : null;

    const [pathPositions, setPathPositions] = useState(storedPath);
    const [loading,       setLoading]       = useState(!storedPath && !!depPos && !!destPos);

    const dep  = parsePlace(route.departure_place);
    const dest = parsePlace(route.destination_place);

    useEffect(() => {
        // Only fetch if we have coords but no stored path
        if (storedPath || !depPos || !destPos) return;

        let cancelled = false;
        const url = `${OSRM}/${depPos[1]},${depPos[0]};${destPos[1]},${destPos[0]}?overview=full&geometries=geojson`;

        fetch(url)
            .then(r => r.json())
            .then(data => {
                if (cancelled) return;
                const coords = data.routes?.[0]?.geometry?.coordinates;
                if (coords) setPathPositions(coords.map(([lng, lat]) => [lat, lng]));
            })
            .catch(() => {})
            .finally(() => { if (!cancelled) setLoading(false); });

        return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [route.id]);   // re-fetch only if the route itself changes; depPos/destPos are derived from route

    const allPositions = pathPositions ?? [depPos, destPos].filter(Boolean);
    const center       = depPos ?? [45.9432, 24.9668];

    return (
        <div className="route-modal-overlay" onClick={onClose}>
            <div className="route-modal" onClick={e => e.stopPropagation()}>

                <div className="route-modal-header">
                    <div className="route-modal-title">
                        <span className="route-city">{dep.city  || route.departure_place}</span>
                        <span className="route-modal-arrow"> </span>
                        <span className="route-city">{dest.city || route.destination_place}</span>
                    </div>
                    <button className="route-modal-close" onClick={onClose}><X size={16} /></button>
                </div>

                {loading && <p className="route-modal-loading">Se incarca harta...</p>}

                <div className="route-modal-map-wrap">
                    <MapContainer center={center} zoom={7} className="route-modal-map">
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        />
                        {pathPositions && (
                            <Polyline
                                positions={pathPositions}
                                pathOptions={{ color: "var(--primary, #6366f1)", weight: 4, opacity: 0.85 }}
                            />
                        )}
                        {depPos  && <Marker position={depPos}  icon={pinIcon("#6366f1")} />}
                        {destPos && <Marker position={destPos} icon={pinIcon("#e11d48")} />}
                        {allPositions.length >= 2 && <FitBounds positions={allPositions} />}
                    </MapContainer>
                </div>

                <div className="route-modal-meta">
                    <span className="route-street">{dep.street  || route.departure_place}</span>
                    <span className="route-modal-arrow">-&gt;</span>
                    <span className="route-street">{dest.street || route.destination_place}</span>
                </div>
            </div>
        </div>
    );
};

export default RouteMapModal;