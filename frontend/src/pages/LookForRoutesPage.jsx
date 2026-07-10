import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAllRoutes } from "../api/users.js";
import { getStoredAuth, isLoggedAsUser } from "../utils/auth.js";
import RouteCard from "../components/RouteCard.jsx";
import LocationPicker from "../components/LocationPicker.jsx";
import "../styles/AddPassenger.css";
import "../styles/Routes.css";


const LookForRoutesPage = () => {
    const navigate = useNavigate();
    const { role } = getStoredAuth();

    const [routes, setRoutes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [departureLoc, setDepartureLoc] = useState(null);
    const [destinationLoc, setDestinationLoc] = useState(null);
    const [timeFrom, setTimeFrom] = useState("");
    const [timeTo, setTimeTo] = useState("");

    const fetchRoutes = async () => {
        setLoading(true);
        setError(null);
        try {
            const params = {};

            if (departureLoc?.lat != null && departureLoc?.lng != null) {
                params.departure_lat = departureLoc.lat;
                params.departure_lng = departureLoc.lng;
            } else if (departureLoc?.label?.trim()) {
                params.departure_place = departureLoc.label.trim();
            }

            if (destinationLoc?.lat != null && destinationLoc?.lng != null) {
                params.destination_lat = destinationLoc.lat;
                params.destination_lng = destinationLoc.lng;
            } else if (destinationLoc?.label?.trim()) {
                params.destination_place = destinationLoc.label.trim();
            }

            if (timeFrom) {
                params.departure_time_from = timeFrom;
            }
            if (timeTo) {
                params.departure_time_to = timeTo;
            }

            const res = await getAllRoutes(params);
            setRoutes(res.data.data ?? []);
        } catch (err) {
            setError(err.response?.data?.detail ?? err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if ( isLoggedAsUser() ) {
            fetchRoutes();
        }
    }, []);

    if (!role) {
        return (
            <div className="page-center">
                <h2 style={{ color: "white", textAlign: "center", marginTop: "80px" }}>
                    Autentifica-te pentru a vedea si rezerva rute.
                </h2>
                <div style={{ display: "flex", justifyContent: "center", gap: "20px", marginTop: "20px" }}>
                    <button className="add-passenger-button" onClick={() => navigate("/login")}>Login</button>
                    <button className="add-passenger-button" onClick={() => navigate("/register")}>Inregistrare</button>
                </div>
            </div>
        );
    }

    return (
        <>
            <h1 style={{ marginTop: "40px" }}>Cauta rute</h1>

            <form
                className="add-passenger-form"
                style={{ display: "flex", flexDirection: "column", gap: "16px" }}
                onSubmit={e => { e.preventDefault(); fetchRoutes(); }}
            >
                <LocationPicker label="De la..."   value={departureLoc}   onChange={setDepartureLoc}   field="departure"   />
                <LocationPicker label="Pana la..." value={destinationLoc} onChange={setDestinationLoc} field="destination" />

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "3px", minWidth: "180px" }}>
                        <label className="form-label">Plecare dupa</label>
                        <input
                            type="datetime-local"
                            value={timeFrom}
                            onChange={e => setTimeFrom(e.target.value)}
                            style={{ margin: "0" }} />
                    </div>
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "3px", minWidth: "180px" }}>
                        <label className="form-label">Plecare inainte de</label>
                        <input
                            type="datetime-local"
                            value={timeTo}
                            onChange={e => setTimeTo(e.target.value)}
                            style={{ margin: "0" }} />
                    </div>
                </div>

                <button type="submit" className="search-btn">Cauta</button>
            </form>

            {loading && <p className="page-status">Se incarca rutele...</p>}
            {error && <p className="error-msg">{error}</p>}
            {!loading && !error && routes.length === 0 && (
                <p className="page-status">Nu exista rute disponibile.</p>
            )}

            <div className="routes-list">
                {routes.map(route => (
                    <RouteCard key={route.id} route={route} onBook={fetchRoutes} />
                ))}
            </div>
        </>
    );
};

export default LookForRoutesPage;
