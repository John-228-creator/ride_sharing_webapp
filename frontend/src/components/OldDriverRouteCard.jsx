import { Users, ArrowRight } from "lucide-react";
import RouteDetails, { RoutePlaces } from "./RouteDetails.jsx";

/** Read-only route card shown in the "past routes" section. */
const OldDriverRouteCard = ({ route, reservationCount, onDetails }) => (
    <div className="route-card" style={{ opacity: 0.72 }}>
        <RoutePlaces
            departure={route.departure_place}
            destination={route.destination_place}
            arrow={<ArrowRight size={16} />}
        />

        <RouteDetails route={route} seatsLabel="locuri">
            <span className="icon-label" style={{ fontSize: "0.88rem" }}>
                <Users size={13} />
                {reservationCount ?? "..."}
                {reservationCount === 1 ? "rezervare" : "rezervari"}
            </span>
        </RouteDetails>

        <div className="route-card-bottom" style={{ justifyContent: "flex-end" }}>
            <button className="update-passenger-button" onClick={() => onDetails(route.id)}>
                Detalii
            </button>
        </div>
    </div>
);

export default OldDriverRouteCard;
