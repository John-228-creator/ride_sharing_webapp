import { useState } from "react";
import { deleteReservation, getRatings, deleteRating } from "../api/users.js";
import { formatDuration } from "../utils/format.js";
import { Timer, Star, ArrowRight } from "lucide-react";
import RouteDetails, { RoutePlaces } from "./RouteDetails.jsx";
import DriverAvatar from "./DriverAvatar.jsx";
import RatingForm from "./RatingForm.jsx";
import StatusMessage from "./ui/StatusMessage.jsx";


/**
 * mode:
 *   "active" - future departure  -> Cancel button
 *   "enroute" - started, not ended -> no buttons
 *   "past" - finished -> Rating button
 */

const ReservationCard = ({ route, driver, avgRating, myRating: initialMyRating, passengerId, mode, onCancelled, onRatingChange }) => {
    const [myRating, setMyRating] = useState(initialMyRating ?? null);
    const [showRating, setShowRating] = useState(false);
    const [cancelMsg, setCancelMsg] = useState(null);
    const [cancelOk, setCancelOk] = useState(null);

    const duration = formatDuration(route.departure_time, route.destination_time);

    const refreshRatings = () => {
        if (!driver) return;
        Promise.all([
            getRatings({ driver_id: driver.driver_id }),
            getRatings({ passenger_id: passengerId, driver_id: driver.driver_id }),
        ]).then(([allRes, myRes]) => {
            const myList = myRes.data.data ?? [];
            setMyRating(myList.length > 0 ? myList[0] : null);
            if (onRatingChange) onRatingChange(allRes.data.data ?? []);
        }).catch(() => {});
    };

    const handleCancel = async () => {
        if (!window.confirm("Anulezi rezervarea?")) return;
        try {
            await deleteReservation({ route_id: route.id, passenger_id: passengerId });
            setCancelOk(true);
            setCancelMsg("Rezervare anulata.");
            setTimeout(() => onCancelled?.(), 700);
        } catch (err) {
            setCancelOk(false);
            setCancelMsg(err.response?.data?.detail ?? err.message);
        }
    };

    const handleDeleteRating = async () => {
        if (!myRating) return;
        try {
            await deleteRating(myRating.id);
            setMyRating(null);
            refreshRatings();
        } catch (err) {
            setCancelOk(false);
            setCancelMsg(err.response?.data?.detail ?? err.message);
        }
    };

    return (
        <div className="route-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                {/* Left: route + driver */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
                    <RoutePlaces
                        departure={route.departure_place}
                        destination={route.destination_place}
                        arrow={<ArrowRight size={16} />}
                    />

                    {duration && <span className="route-duration icon-label"><Timer size={13} /> {duration}</span>}

                    <RouteDetails route={route} showSeats={false} />

                    <div className="route-driver">
                        <DriverAvatar driver={driver} avgRating={avgRating} driverId={driver?.driver_id} />

                        {driver?.car_model && (
                            <span className="driver-car" style={{ paddingLeft: "50px" }}>
                                {driver.car_model}{driver.car_color ? ` - ${driver.car_color}` : ""}
                            </span>
                        )}
                    </div>
                </div>

                {/* Right: action buttons */}
                {(mode === "active" || mode === "past") && (
                    <div className="btn-group" style={{ flexShrink: 0, borderLeft: "1px solid var(--border)", paddingLeft: "16px" }}>
                        {mode === "active" && (
                            cancelMsg
                                ? <StatusMessage
                                    ok={cancelOk}
                                    msg={cancelMsg}
                                    style={{ margin: 0, fontSize: "0.82rem", textAlign: "center" }}
                                />
                                : <button className="delete-passenger-button" onClick={handleCancel}>Anuleaza</button>
                        )}

                        {mode === "past" && !showRating && (
                            myRating ? (
                                <div className="btn-group">
                                    <button className="update-passenger-button" onClick={
                                        () => setShowRating(true)
                                    }>
                                        Editeaza
                                    </button>
                                    <button
                                        className="avatar-btn avatar-btn-cancel"
                                        onClick={handleDeleteRating}
                                    >
                                        Sterge
                                    </button>
                                </div>
                            ) : (
                                <button className="update-passenger-button" onClick={() => setShowRating(true)}>
                                    <span className="icon-label"><Star size={13} fill="#f5a623" stroke="#f5a623" /> Recenzie</span>
                                </button>
                            )
                        )}

                        {cancelMsg && mode === "past" && (
                            <StatusMessage
                                ok={cancelOk}
                                msg={cancelMsg}
                                style={{ margin: 0, fontSize: "0.82rem", textAlign: "center" }}
                            />
                        )}
                    </div>
                )}
            </div>

            {/* Existing rating summary */}
            {mode === "past" && myRating && !showRating && (
                <div className="existing-rating">
                    <span>Recenzia ta: </span>
                    <span className="stars">

                        {Array.from({ length: myRating.rating }, (_, i) =>
                            <Star key={`f${i}`} size={13} fill="#f5a623" stroke="#f5a623" />)}
                        {Array.from({ length: 5 - myRating.rating }, (_, i) =>
                            <Star key={`e${i}`} size={13} fill="none" stroke="#888" />)}

                    </span>
                    {myRating.description && <span className="rating-desc">"{myRating.description}"</span>}
                </div>
            )}

            {/* Rating form */}
            {showRating && driver && (
                <div className="reservation-rating-section">
                    <RatingForm
                        driverId={driver.driver_id}
                        passengerId={passengerId}
                        existing={myRating}
                        onDone={() => { setShowRating(false); refreshRatings(); }}
                    />
                </div>
            )}
        </div>
    );
};

export default ReservationCard;
