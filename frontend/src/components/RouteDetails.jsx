import { Clock, Armchair } from "lucide-react";
import { formatDateTime } from "../utils/format.js";
import { parsePlace } from "../utils/parsePlace.js";

/**
 * Shared route detail block used by all route cards.
 * Shows departure/arrival times, seat count, and any extra children.
 */
const RouteDetails = ({ route, seatsLabel = "locuri disponibile", showSeats = true, children }) => (
    <div className="route-details">
        <div className="route-times">
            <span className="icon-label"><Clock size={13} /> {formatDateTime(route.departure_time)}</span>
            <span className="icon-label"><Clock size={13} /> {formatDateTime(route.destination_time)}</span>
        </div>
        {showSeats && (
            <span className="icon-label route-seats">
                <Armchair size={13} /> {route.seats} {seatsLabel}
            </span>
        )}
        {children}
    </div>
);

/** Route header: City -> City with street subtitles. */
export const RoutePlaces = ({ departure, destination, arrow }) => {
    const dep  = parsePlace(departure);
    const dest = parsePlace(destination);

    return (
        <div className="route-places">
            <div className="route-place-block">
                <span className="route-city">{dep.city  || departure}</span>
                {dep.street  && <span className="route-street">{dep.street}</span>}
            </div>
            <span className="route-arrow">{arrow}</span>
            <div className="route-place-block">
                <span className="route-city">{dest.city || destination}</span>
                {dest.street && <span className="route-street">{dest.street}</span>}
            </div>
        </div>
    );
};

export default RouteDetails;
