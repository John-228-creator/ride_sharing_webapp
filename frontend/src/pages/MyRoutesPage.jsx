import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getDriverRoutes, deleteRoute, deleteRouteReservations, getAllReservations } from "../api/users.js";
import { getStoredAuth, isDriver } from "../utils/auth.js";
import { History, ChevronUp } from "lucide-react";
import RouteForm from "../components/RouteForm.jsx";
import DriverRouteCard from "../components/DriverRouteCard.jsx";
import OldDriverRouteCard from "../components/OldDriverRouteCard.jsx";
import StatusMessage from "../components/ui/StatusMessage.jsx";
import "../styles/AddPassenger.css";
import "../styles/Routes.css";


const MyRoutesPage = () => {
    const navigate = useNavigate();

    const { driverId } = getStoredAuth();

    const [routes, setRoutes] = useState([]);
    const [reservationCounts, setReservationCounts] = useState({});
    const [oldRoutes, setOldRoutes] = useState([]);
    const [oldCounts, setOldCounts] = useState({});
    const [showOldRoutes, setShowOldRoutes] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingOld, setLoadingOld]  = useState(false);
    const [creating, setCreating] = useState(false);
    const [editRoute, setEditRoute] = useState(null);
    const [pageMsg, setPageMsg] = useState(null);
    const [pageOk,  setPageOk] = useState(null);

    useEffect(() => {
        if ( !isDriver() ) {
            navigate("/login");
            return;
        }
        fetchRoutes();
    }, []);

    const fetchCounts = async (loadedRoutes) => {
        const entries = await Promise.all(
            loadedRoutes.map(async (route) => {
                try {
                    const r = await getAllReservations({ route_id: route.id });
                    return [route.id, (r.data.data ?? []).length];
                } catch {
                    return [route.id, 0];
                }
            })
        );
        return Object.fromEntries(entries);
    };

    const fetchRoutes = async () => {
        setLoading(true);
        try {
            const res = await getDriverRoutes(driverId);
            const loaded = res.data.data ?? [];
            setRoutes(loaded);
            setReservationCounts(await fetchCounts(loaded));
        } catch (err) {
            setPageMsg(err.response?.data?.detail ?? err.message);
            setPageOk(false);
        } finally {
            setLoading(false);
        }
    };

    const fetchOldRoutes = async () => {
        setLoadingOld(true);
        try {
            const res = await getDriverRoutes(driverId, { include_past: true });
            const loaded = res.data.data ?? [];
            setOldRoutes(loaded);
            setOldCounts(await fetchCounts(loaded));
        } catch (err) {
            setPageMsg(err.response?.data?.detail ?? err.message);
            setPageOk(false);
        } finally {
            setLoadingOld(false);
        }
    };

    const handleToggleOldRoutes = () => {
        const next = !showOldRoutes;
        setShowOldRoutes(next);
        if (next && oldRoutes.length === 0) fetchOldRoutes();
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Stergi ruta?")) return;
        try {
            await deleteRoute(id);
            fetchRoutes();
        } catch (err) {
            setPageOk(false);
            setPageMsg(err.response?.data?.detail ?? err.message);
        }
    };

    const handleCancelAll = async (route) => {
        if (!window.confirm(`Anulezi toate rezervarile pe ruta ${route.departure_place} -> ${route.destination_place}?`)) return;
        try {
            await deleteRouteReservations({ route_id: route.id });
            setPageOk(true);
            setPageMsg("Rezervarile au fost anulate.");
            fetchRoutes();
        } catch (err) {
            setPageOk(false);
            setPageMsg(err.response?.data?.detail ?? err.message);
        }
    };

    return (
        <>
            <h1 style={{ marginTop: "40px" }}>Rutele mele</h1>

            {!creating && !editRoute && (
                <button className="add-passenger-button" onClick={() => setCreating(true)}>
                    + Ruta noua
                </button>
            )}

            {creating && (
                <RouteForm
                    driverId={driverId}
                    onSave={() => {
                        setCreating(false);
                        fetchRoutes();
                    }}
                    onCancel={() => setCreating(false)}
                />
            )}

            {editRoute && (
                <RouteForm
                    initial={editRoute}
                    driverId={driverId}
                    onSave={() => {
                        setEditRoute(null);
                        fetchRoutes();
                    }}
                    onCancel={() => setEditRoute(null)}
                />
            )}

            <StatusMessage ok={pageOk} msg={pageMsg} />

            {loading && <p className="page-status">Se incarca...</p>}
            {!loading && routes.length === 0 && (
                <p className="page-status">Nu ai rute active create inca.</p>
            )}

            <div className="routes-list">
                {routes.map(route => (
                    <DriverRouteCard
                        key={route.id}
                        route={route}
                        reservationCount={reservationCounts[route.id] ?? null}
                        onEdit={r => {
                            setEditRoute(r);
                            setCreating(false);
                        }}
                        onDelete={handleDelete}
                        onCancelAll={handleCancelAll}
                        onDetails={id => navigate(`/my-routes/${id}/reservations`)}
                    />
                ))}
            </div>

            {!creating && !editRoute && (
                <div style={{ display: "flex", justifyContent: "center", margin: "8px 0 24px" }}>
                    <button
                        className="add-passenger-form-button btn-secondary"
                        style={{ height: "38px", padding: "0 24px", fontSize: "0.875rem" }}
                        onClick={handleToggleOldRoutes}
                    >
                        {showOldRoutes
                            ? <span className="icon-label"><ChevronUp size={14} /> Ascunde rutele trecute</span>
                            : <span className="icon-label"><History size={14} /> Vezi rutele trecute</span>
                        }
                    </button>
                </div>
            )}

            {showOldRoutes && (
                <>
                    <h2 style={{ margin: "0 5% 8px", fontSize: "1.1rem", color: "var(--text-muted)" }}>
                        Rute trecute
                    </h2>
                    {loadingOld && <p className="page-status">Se incarca...</p>}
                    {!loadingOld && oldRoutes.length === 0 && (
                        <p className="page-status">Nu ai rute trecute.</p>
                    )}
                    <div className="routes-list" style={{ marginBottom: "32px" }}>
                        {oldRoutes.map(route => (
                            <OldDriverRouteCard
                                key={route.id}
                                route={route}
                                reservationCount={oldCounts[route.id] ?? null}
                                onDetails={id => navigate(`/my-routes/${id}/reservations`)}
                            />
                        ))}
                    </div>
                </>
            )}
        </>
    );
};

export default MyRoutesPage;
