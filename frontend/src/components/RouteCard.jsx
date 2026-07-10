import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { postReservation, getDriverById, getRatings } from "../api/users.js";
import { getStoredAuth, isLoggedAsUser, isDriver } from "../utils/auth.js";
import { ArrowRight, MessageSquare } from "lucide-react";
import RouteDetails, { RoutePlaces } from "./RouteDetails.jsx";
import DriverAvatar from "./DriverAvatar.jsx";
import RouteMapModal from "./RouteMapModal.jsx";
import StatusMessage from "./ui/StatusMessage.jsx";


/** A single route card shown in the public routes listing. */
const RouteCard = ({ route, onBook }) => {
    const [driver, setDriver] = useState(null);
    const [avgRating, setAvgRating] = useState(null);
    const [booking, setBooking] = useState(false);
    const [bookMsg, setBookMsg] = useState(null);
    const [bookOk, setBookOk] = useState(null);
    const [showMap, setShowMap] = useState(false);

    const navigate = useNavigate();
    const { passengerId, driverId } = getStoredAuth();
    const isOwnRoute = isDriver() && route.driver_id === driverId;

    useEffect(() => {
        getDriverById(route.driver_id)
            .then(res => setDriver(res.data.data))
            .catch(() => {});

        getRatings({ driver_id: route.driver_id })
            .then(res => {
                const list = res.data.data ?? [];
                if (list.length > 0)
                    setAvgRating(list.reduce((s, r) => s + r.rating, 0) / list.length);
            })
            .catch(() => {});
    }, [route.driver_id]);

    const handleBook = async () => {
        if (booking) return;
        setBooking(true);
        try {
            await postReservation({ route_id: route.id, passenger_id: passengerId });
            setBookOk(true);
            setBookMsg("Rezervare efectuata!");
            if (onBook) onBook();
        } catch (err) {
            setBookOk(false);
            setBookMsg(err.response?.data?.detail ?? err.message);
        } finally {
            setBooking(false);
        }
    };

    return (
        <>
            <div className="route-card" onClick={() => setShowMap(true)} style={{ cursor: "pointer" }}>
                <RoutePlaces
                    departure={route.departure_place}
                    destination={route.destination_place}
                    arrow={<ArrowRight size={16} />}
                />

                <RouteDetails route={route} seatsLabel="locuri disponibile" />

                <div className="route-card-bottom">
                    <div className="route-driver">
                        <DriverAvatar
                            driver={driver}
                            avgRating={avgRating}
                            driverId={route.driver_id}
                        />
                        {driver?.car_model && (
                            <span className="driver-car">
                                {driver.car_model}{driver.car_color ? ` - ${driver.car_color}` : ""}
                            </span>
                        )}
                    </div>

                    {isLoggedAsUser() && (
                        <div className="route-book" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                            {/* Message button, shown for all logged-in users except own route */}
                            {!isOwnRoute && driver && (
                                <button
                                    className="update-passenger-button"
                                    style={{ display: "flex", alignItems: "center", gap: "5px" }}
                                    onClick={e => {
                                        e.stopPropagation();
                                        navigate(`/chats/${driver.id}`);
                                    }}
                                    title="Trimite mesaj soferului"
                                >
                                    <MessageSquare size={14} />
                                    Mesaj
                                </button>
                            )}

                            {/* Book button */}
                            {isOwnRoute ? (
                                <span className="no-rating">Ruta ta</span>
                            ) : bookMsg ? (
                                <StatusMessage ok={bookOk} msg={bookMsg} style={{ margin: 0 }} />
                            ) : (
                                <button
                                    className="book-btn"
                                    onClick={e => { e.stopPropagation(); handleBook(); }}
                                    disabled={booking}
                                >
                                    {booking ? "..." : "Rezerva"}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
            {showMap &&
                <RouteMapModal route={route} onClose={() => setShowMap(false)}/>
            }
        </>
    );
};

export default RouteCard;
