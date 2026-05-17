import { Users, ArrowRight } from "lucide-react";
import RouteDetails, { RoutePlaces } from "./RouteDetails.jsx";

/** Route card shown for active (future) routes on the driver's own routes page. */
const DriverRouteCard = ({ route, reservationCount, onEdit, onDelete, onCancelAll, onDetails }) => {
    const hasReservations = reservationCount > 0;
    const stop = (fn) => (e) => { e.stopPropagation(); fn(); };

    return (
        <div className="route-card" style={{ cursor: "pointer" }} onClick={() => onDetails(route.id)}>
            <RoutePlaces
                departure={route.departure_place}
                destination={route.destination_place}
                arrow={<ArrowRight size={16} />}
            />
            <RouteDetails route={route} seatsLabel="locuri">
                <span
                    className="icon-label"
                    style={{
                        color:      hasReservations ? "var(--primary)" : "var(--text-muted)",
                        fontWeight: hasReservations ? 600 : 400,
                        fontSize:   "0.88rem",
                    }}
                >
                    <Users size={13} /> {reservationCount ?? "..."} {reservationCount === 1 ? "rezervare" : "rezervari"}
                </span>
            </RouteDetails>
            <div className="route-card-bottom" style={{ justifyContent: "flex-end" }}>
                <div className="passenger-card-right">
                    <button className="update-passenger-button" onClick={stop(() => onEdit(route))}>
                        Editeaza
                    </button>
                    <button
                        className="delete-passenger-button"
                        onClick={stop(() => onCancelAll(route))}
                        disabled={!hasReservations}
                        style={!hasReservations ? { opacity: 0.4, cursor: "not-allowed" } : {}}
                        title={!hasReservations ? "Nu exista rezervari de anulat" : "Anuleaza toate rezervarile"}
                    >
                        Anuleaza rezervari
                    </button>
                    <button className="delete-passenger-button" onClick={stop(() => onDelete(route.id))}>
                        Sterge
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DriverRouteCard;
