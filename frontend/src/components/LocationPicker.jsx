import { useState, useEffect, useRef, useCallback } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Search, X, MapPin, Map } from "lucide-react";
import { pinIcon } from "../utils/mapUtils.js";
import { getPlaceSuggestions } from "../api/users.js";
import "../styles/LocationPicker.css";


const ROMANIA_CENTER = [45.9432, 24.9668];
const ZOOM_COUNTRY= 7;
const ZOOM_STREET = 14;

const MapController = ({ center, zoom }) => {
    const map = useMap();
    const first = useRef(true);
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        if (center) map.setView(center, zoom, { animate: true, duration: 0.5 });
    }, [center, zoom, map]);
    return null;
};

const ClickHandler = ({ onClick }) => {
    useMapEvents({ click: onClick });
    return null;
};


const LocationPicker = ({ label, value, onChange, field = "departure" }) => {
    const initPos = value?.lat != null ? [value.lat, value.lng] : null;

    const [text, setText] = useState(value?.label ?? "");
    const [pos, setPos] = useState(initPos);
    const [showMap, setShowMap] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [showSugg, setShowSugg] = useState(false);
    const [loading, setLoading] = useState(false);
    const debounceRef = useRef(null);
    const wrapRef = useRef(null);
    const inputRef = useRef(null);

    // Close suggestions on outside click
    useEffect(() => {
        const handler = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setShowSugg(false);
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const fetchSuggestions = useCallback(async (query) => {
        if (!query.trim() || query.trim().length < 2) {
            setSuggestions([]);
            setShowSugg(false);
            return;
        }
        setLoading(true);
        try {
            const [dbRes, nomRes] = await Promise.allSettled([
                getPlaceSuggestions(query, field),
                fetch(
                    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`,
                    { headers: { "Accept-Language": "ro", "User-Agent": "carpooling-app/1.0" } }
                ).then(r => r.json()),
            ]);

            const dbItems = dbRes.status === "fulfilled"
                ? (dbRes.value.data?.data ?? []).map(lbl => ({ label: lbl, source: "db" }))
                : [];

            const nomItems = nomRes.status === "fulfilled"
                ? (nomRes.value ?? []).map(s => ({ label: s.display_name, lat: parseFloat(s.lat), lng: parseFloat(s.lon), source: "nominatim" }))
                : [];

            const dbLabels = new Set(dbItems.map(d => d.label.toLowerCase()));
            const filtered = nomItems.filter(n => !dbLabels.has(n.label.toLowerCase()));
            const merged = [...dbItems, ...filtered];

            setSuggestions(merged);
            setShowSugg(merged.length > 0);
        } finally {
            setLoading(false);
        }
    }, [field]);

    const reverseGeocode = useCallback(async (lat, lng) => {
        setLoading(true);
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
                { headers: { "Accept-Language": "ro", "User-Agent": "carpooling-app/1.0" } }
            );
            const data = await res.json();
            const lbl = data.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
            setText(lbl);
            setPos([lat, lng]);
            setSuggestions([]);
            setShowSugg(false);
            setShowMap(false);
            onChange({ label: lbl, lat, lng });
        } catch {
            const lbl = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
            setText(lbl); setPos([lat, lng]);
            setShowMap(false);
            onChange({ label: lbl, lat, lng });
        } finally {
            setLoading(false);
        }
    }, [onChange]);

    const handleChange = (e) => {
        const val = e.target.value;
        setText(val);
        onChange(val.trim() ? { label: val } : null);
        clearTimeout(debounceRef.current);

        if (val.trim().length < 2) {
            setSuggestions([]);
            setShowSugg(false);
            return;
        }
        debounceRef.current = setTimeout(() => fetchSuggestions(val), 350);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            clearTimeout(debounceRef.current);
            fetchSuggestions(text);
        }
    };

    const selectSuggestion = (s) => {
        setText(s.label);
        if (s.lat != null) {
            setPos([s.lat, s.lng]);
        }
        setSuggestions([]);
        setShowSugg(false);
        setShowMap(false);
        onChange(s.lat != null ? { label: s.label, lat: s.lat, lng: s.lng } : { label: s.label });
    };

    const clear = () => {
        setText(""); setPos(null);
        setSuggestions([]); setShowSugg(false);
        clearTimeout(debounceRef.current);
        onChange(null);
    };

    const handleMapClick = useCallback((e) =>
        reverseGeocode(e.latlng.lat, e.latlng.lng), [reverseGeocode]);
    const handleMarkerDrag = useCallback((e) => {
        const { lat, lng } = e.target.getLatLng();
        reverseGeocode(lat, lng);
        }, [reverseGeocode]
    );

    return (
        <div className="location-picker" ref={wrapRef}>
            {label && <label className="form-label">{label}</label>}

            <div className="lp-input-wrap">
                <Search
                    size={14}
                    className="lp-search-icon lp-search-icon--btn"
                    onClick={() => {
                        inputRef.current?.focus();
                        fetchSuggestions(text || " ");
                    }}
                />
                <input
                    ref={inputRef}
                    className="lp-input"
                    value={text}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    onFocus={() => {
                        fetchSuggestions(text || " ");
                        suggestions.length > 0 && setShowSugg(true);
                    }}
                    placeholder="Scrie sau alege pe harta..."
                    autoComplete="off"
                />
                {loading && <span className="lp-spinner" />}
                {text && !loading && (
                    <button type="button" className="lp-clear" onClick={clear} style={{ right: "30px" }}>
                        <X size={13} />
                    </button>
                )}
                <button
                    type="button"
                    className={`lp-map-toggle ${showMap ? "lp-map-toggle--active" : ""}`}
                    onClick={() => setShowMap(v => !v)}
                    title={showMap ? "Ascunde harta" : "Alege pe harta"}
                >
                    <Map size={14} />
                </button>
            </div>

            {showSugg && suggestions.length > 0 && (
                <ul className="lp-suggestions">
                    {suggestions.map((s, i) => {
                        const isFirstNominatim = s.source === "nominatim" && (i === 0 || suggestions[i - 1].source === "db");
                        const hasDb = suggestions.some(x => x.source === "db");
                        return (
                            // Key must be on the outermost element, not inside a keyless <>
                            <li key={`${s.source}-${i}`}>
                                {isFirstNominatim && hasDb && (
                                    <div className="lp-divider">Nominatim</div>
                                )}
                                <div className="lp-suggestion" onMouseDown={() => selectSuggestion(s)}>
                                    <MapPin
                                        size={12}
                                        style={{
                                            flexShrink: 0, marginTop: 2, opacity: 0.55,
                                            color: s.source === "db" ? "var(--primary)" : "inherit"
                                        }}
                                    />
                                    <span>{s.label}</span>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            {showMap && (
                <div className="lp-map-wrap">
                    <MapContainer center={pos ?? ROMANIA_CENTER} zoom={pos ? ZOOM_STREET : ZOOM_COUNTRY} className="lp-map" attributionControl>
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        />
                        {pos && <Marker position={pos} icon={pinIcon()} draggable eventHandlers={{ dragend: handleMarkerDrag }} />}
                        <MapController center={pos ?? ROMANIA_CENTER} zoom={pos ? ZOOM_STREET : ZOOM_COUNTRY} />
                        <ClickHandler onClick={handleMapClick} />
                    </MapContainer>
                </div>
            )}
        </div>
    );
};

export default LocationPicker;
