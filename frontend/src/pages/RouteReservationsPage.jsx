import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getAllReservations, getRouteById } from "../api/users.js";
import { isDriver } from "../utils/auth.js";
import { ArrowRight, ArrowLeft } from "lucide-react";
import PassengerReservationCard from "../components/PassengerReservationCard.jsx";
import RouteDetails, { RoutePlaces } from "../components/RouteDetails.jsx";
import "../styles/AddPassenger.css";
import "../styles/Routes.css";

const RouteReservationsPage = () => {
    const navigate    = useNavigate();
    const { routeId } = useParams();

    const [route,        setRoute]        = useState(null);
    const [reservations, setReservations] = useState([]);
    const [loading,      setLoading]      = useState(true);
    const [error,        setError]        = useState(null);

    useEffect(() => {
        if (!isDriver()) { navigate("/login"); return; }
        fetchData();
    }, [routeId]);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const [routeRes, reservationsRes] = await Promise.all([
                getRouteById(routeId),
                getAllReservations({ route_id: routeId }),
            ]);
            setRoute(routeRes.data.data);
            setReservations(reservationsRes.data.data ?? []);
        } catch (err) {
            setError(err.response?.data?.detail ?? err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div style={{ margin: "32px 5% 0" }}>
                <button
                    className="add-passenger-form-button btn-secondary"
                    style={{ width: "auto", padding: "0 20px", height: "38px", fontSize: "0.875rem" }}
                    onClick={() => navigate("/my-routes")}
                >
                    <ArrowLeft size={14} /> Inapoi la rutele mele
                </button>
            </div>

            <h1 style={{ marginTop: "24px" }}>Rezervari ruta</h1>

            {route && (
                <div className="profile-banner" style={{ marginBottom: "8px" }}>
                    <div style={{ flex: 1 }}>
                        <div style={{ marginBottom: "10px" }}>
                            <RoutePlaces
                                departure={route.departure_place}
                                destination={route.destination_place}
                                arrow={<ArrowRight size={16} />}
                            />
                        </div>
                        <RouteDetails route={route} seatsLabel="locuri totale" />
                    </div>
                    <div style={{
                        flexShrink: 0, textAlign: "center",
                        background: "var(--surface-2)", border: "1px solid var(--border)",
                        borderRadius: "var(--radius-lg)", padding: "14px 22px",
                    }}>
                        <div style={{
                            color: reservations.length > 0 ? "var(--primary)" : "var(--text-muted)",
                            fontWeight: 700, fontSize: "1.8rem", lineHeight: 1,
                        }}>
                            {loading ? "..." : reservations.length}
                        </div>
                        <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: "4px" }}>
                            {reservations.length === 1 ? "rezervare" : "rezervari"}
                        </div>
                    </div>
                </div>
            )}

            {loading && <p className="page-status">Se incarca...</p>}
            {error   && <p className="error-msg" style={{ margin: "20px 5%" }}>{error}</p>}
            {!loading && !error && reservations.length === 0 && (
                <p className="page-status">Nu exista rezervari pentru aceasta ruta.</p>
            )}

            <div className="routes-list">
                {reservations.map(r => (
                    <PassengerReservationCard key={r.passenger_id} passengerId={r.passenger_id} />
                ))}
            </div>
        </>
    );
};

export default RouteReservationsPage;
