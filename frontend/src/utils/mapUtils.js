import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";

/**
 * Fits the map viewport to the given positions array on mount / change.
 * Must be rendered inside a <MapContainer>.
 */
export const FitBounds = ({ positions }) => {
    const map = useMap();
    useEffect(() => {
        if (positions?.length >= 2)
            map.fitBounds(L.latLngBounds(positions), { padding: [40, 40] });
    }, [map, positions]);
    return null;
};

/**
 * Creates a small circular Leaflet divIcon in the given colour.
 */
export const pinIcon = (color = "#6366f1") => L.divIcon({
    className:  "lp-pin-container",
    html:       `<div class="lp-pin" style="background:${color};box-shadow:0 0 0 2px ${color},0 3px 10px rgba(0,0,0,.45)"></div>`,
    iconSize:   [20, 20],
    iconAnchor: [10, 10],
});
