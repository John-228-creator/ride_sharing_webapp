import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAllReservations, getRouteById, getDriverById, getRatings } from "../api/users.js";
import { History, ChevronUp } from "lucide-react";
import { getStoredAuth, isLoggedAsUser } from "../utils/auth.js";
import ReservationCard from "../components/ReservationCard.jsx";
import "../styles/AddPassenger.css";
import "../styles/Routes.css";


/** Enriches a raw reservation with route, driver, ratings and mode. */
const enrichReservation = async (reservation, passengerId) => {
    const routeRes = await getRouteById(reservation.route_id);
    const route = routeRes.data.data;
    const driverRes = await getDriverById(route.driver_id);
    const driver = driverRes.data.data;
    const [allRes, myRes] = await Promise.all([
        getRatings({ driver_id: driver.driver_id }),
        getRatings({ passenger_id: passengerId, driver_id: driver.driver_id }),
    ]);
    const allList = allRes.data.data ?? [];
    const myList = myRes.data.data ?? [];
    const now = Date.now();
    const dep = new Date(route.departure_time).getTime();
    const dest = new Date(route.destination_time).getTime();

    return {
        key: `${reservation.route_id}-${reservation.passenger_id}`,
        route,
        driver,
        avgRating: allList.length > 0 ? allList.reduce((s, r) => s + r.rating, 0) / allList.length : null,
        myRating:  myList.length > 0 ? myList[0] : null,
        mode: now < dep ? "active" : now < dest ? "enroute" : "past",
    };
};

const MyReservationsPage = () => {
    const navigate = useNavigate();
    const { passengerId } = getStoredAuth();

    const [active, setActive] = useState([]);
    const [past, setPast] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showPast, setShowPast] = useState(false);

    useEffect(() => {
        if (!isLoggedAsUser()) {
            navigate("/login");
            return;
        }
        fetchAll();
    }, []);

    const fetchAll = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await getAllReservations({ passenger_id: passengerId });
            const reservations = res.data.data ?? [];
            const enriched = await Promise.all(reservations.map(r => enrichReservation(r, passengerId)));
            setActive(enriched.filter(e => e.mode !== "past"));
            setPast(enriched.filter(e => e.mode === "past"));
        } catch (err) {
            setError(err.response?.data?.detail ?? err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRatingChange = (key, allList) => {
        const update = (list) => list.map(e =>
            e.key === key
                ? { ...e,
                    avgRating: allList.length > 0 ?
                        allList.reduce((s, r) => s + r.rating, 0) / allList.length
                        : null
                }
                : e
        );

        setActive(update);
        setPast(update);
    };

    const renderCard = (e) => (
        <ReservationCard
            key={e.key}
            route={e.route}
            driver={e.driver}
            avgRating={e.avgRating}
            myRating={e.myRating}
            passengerId={passengerId}
            mode={e.mode}
            onCancelled={fetchAll}
            onRatingChange={(allList) => handleRatingChange(e.key, allList)}
        />
    );

    return (
        <>
            <h1 style={{ marginTop: "40px" }}>Rezervarile mele</h1>

            {loading && <p className="page-status">Se incarca...</p>}
            {error && <p className="error-msg">{error}</p>}
            {!loading && !error && active.length === 0 && (
                <p className="page-status">Nu ai rezervari active.</p>
            )}

            <div className="routes-list">{active.map(renderCard)}</div>

            {!loading && past.length > 0 && (
                <div style={{ display: "flex", justifyContent: "center", margin: "8px 0 24px" }}>
                    <button
                        className="add-passenger-form-button btn-secondary"
                        style={{ height: "38px", padding: "0 24px", fontSize: "0.875rem" }}
                        onClick={() => setShowPast(p => !p)}
                    >
                        {showPast
                            ?
                            <span className="icon-label">
                                <ChevronUp size={14} /> Ascunde rezervarile trecute
                            </span>
                            :
                            <span className="icon-label">
                                <History size={14} /> Vezi rezervarile trecute ({past.length})
                            </span>
                        }
                    </button>
                </div>
            )}

            {showPast && (
                <>
                    <h2 style={{ margin: "0 5% 8px", fontSize: "1.1rem", color: "var(--text-muted)" }}>
                        Rezervari trecute
                    </h2>
                    <div className="routes-list" style={{ marginBottom: "32px" }}>{past.map(renderCard)}</div>
                </>
            )}
        </>
    );
};

export default MyReservationsPage;
