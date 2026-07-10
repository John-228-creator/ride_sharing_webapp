import { useState } from "react";
import { postRoute, patchRoute } from "../api/users.js";
import LocationPicker from "./LocationPicker.jsx";
import RoutePathPicker from "./RoutePathPicker.jsx";
import StatusMessage from "./ui/StatusMessage.jsx";


const toDatetimeLocal = (dt) => (dt ? dt.slice(0, 16) : "");

/**
 * Inline create/edit form for a driver route.
 * Pass `initial` to edit an existing route; omit for creation.
 */

const RouteForm = ({ initial, driverId, onSave, onCancel }) => {
    const [departureLoc, setDepartureLoc] = useState(
        initial?.departure_place
            ? {
                label: initial.departure_place,
                lat: initial.departure_lat ?? null,
                lng: initial.departure_lng ?? null
            }
            : null
    );
    const [destinationLoc,  setDestinationLoc]  = useState(
        initial?.destination_place
            ? {
                label: initial.destination_place,
                lat: initial.destination_lat ?? null,
                lng: initial.destination_lng ?? null
            }
            : null
    );
    const [departureTime, setDepartureTime] = useState(initial ? toDatetimeLocal(initial.departure_time) : "");
    const [destinationTime, setDestinationTime] = useState(initial ? toDatetimeLocal(initial.destination_time) : "");
    const [seats, setSeats] = useState(initial?.seats ?? 1);
    const [routePath, setRoutePath] = useState(initial?.route_path ?? null);
    const [message, setMessage] = useState(null);
    const [ok, setOk] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage(null);

        if (!departureLoc?.label) {
            setOk(false);
            setMessage("Alege un punct de plecare.");
            return;
        }
        if (!destinationLoc?.label) {
            setOk(false);
            setMessage("Alege un punct de destinatie.");
            return;
        }

        try {
            const payload = {
                departure_place: departureLoc.label,
                destination_place: destinationLoc.label,
                departure_lat: departureLoc.lat ?? undefined,
                departure_lng: departureLoc.lng ?? undefined,
                destination_lat: destinationLoc.lat ?? undefined,
                destination_lng: destinationLoc.lng ?? undefined,
                departure_time: departureTime,
                destination_time: destinationTime,
                seats: parseInt(seats),
                route_path: routePath ?? undefined,
            };

            if (initial) {
                await patchRoute({id: initial.id, ...payload});
            }
            else {
                await postRoute({driver_id: driverId, ...payload});
            }

            setOk(true);
            setMessage(initial ? "Ruta actualizata!" : "Ruta creata!");
            setTimeout(() => onSave(), 800);
        } catch (err) {
            setOk(false);
            setMessage(err.response?.data?.detail ?? err.message);
        }
    };

    return (
        <form className="add-passenger-form route-form" onSubmit={handleSubmit} id="route-form">
            <LocationPicker
                label="Punct de plecare"
                value={departureLoc}
                onChange={setDepartureLoc}
                field="departure"
            />
            <LocationPicker
                label="Punct de destinatie"
                value={destinationLoc}
                onChange={setDestinationLoc}
                field="destination"
            />

            <div className="social-media-inputs">
                <div style={{ flex: 1 }}>
                    <label className="form-label">Ora plecare</label>
                    <input
                        required
                        type="datetime-local"
                        value={departureTime}
                        onChange={e => setDepartureTime(e.target.value)}
                        style={{ width: "100%", margin: "8px 0" }}
                    />
                </div>
                <div style={{ flex: 1 }}>
                    <label className="form-label">Ora sosire</label>
                    <input
                        required
                        type="datetime-local"
                        value={destinationTime}
                        onChange={e => setDestinationTime(e.target.value)}
                        style={{ width: "100%", margin: "8px 0" }}
                    />
                </div>
            </div>

            <input
                required
                type="number"
                min="1"
                placeholder="Locuri disponibile"
                value={seats}
                onChange={e => setSeats(e.target.value)}
            />

            {departureLoc?.lat != null && destinationLoc?.lat != null && (
                <RoutePathPicker
                    depLat={departureLoc.lat}  depLng={departureLoc.lng}
                    destLat={destinationLoc.lat} destLng={destinationLoc.lng}
                    value={routePath}
                    onChange={setRoutePath}
                />
            )}

            <div style={{ display: "flex", gap: "12px", justifyContent: "center", marginTop: "10px" }}>
                <button type="submit" form="route-form" className="add-passenger-form-button" style={{ width: "140px" }}>
                    {initial ? "Salveaza" : "Creeaza ruta"}
                </button>
                <button type="button" className="add-passenger-form-button" style={{ width: "100px" }} onClick={onCancel}>
                    Anuleaza
                </button>
            </div>

            <StatusMessage ok={ok} msg={message} />
        </form>
    );
};

export default RouteForm;
