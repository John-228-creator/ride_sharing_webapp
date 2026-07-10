import { useNavigate } from "react-router-dom";
import { Star, Car, ChevronRight } from "lucide-react";
import { getAvatarSrc, getInitials } from "../utils/avatar.js";
import usePassengerWithDriver from "../hooks/usePassengerWithDriver.js";


const DriverBadge = () => (
    <span style={{
        marginLeft: "8px", fontSize: "0.72rem", fontWeight: 600,
        color: "var(--primary)",
        background: "color-mix(in srgb, var(--primary) 12%, transparent)",
        border: "1px solid color-mix(in srgb, var(--primary) 30%, transparent)",
        borderRadius: "4px", padding: "1px 6px", verticalAlign: "middle",
    }}>
        <Car size={11} /> Sofer
    </span>
);

const RatingCard = ({ rating }) => {
    const navigate = useNavigate();
    const { passenger, driverId } = usePassengerWithDriver(rating.passenger_id);

    const handleClick = () => {
        if (driverId !== null) navigate(`/driver/${driverId}`);
        else                   navigate(`/passenger/${rating.passenger_id}`);
    };

    const src = getAvatarSrc(passenger?.profile_picture);
    const initials = passenger ? getInitials(passenger.first_name, passenger.last_name) : "?";
    const fullName = passenger ? `${passenger.first_name} ${passenger.last_name}` : "Pasager anonim";

    return (
        <div
            className="rating-card"
            onClick={handleClick}
            style={{ cursor: "pointer" }}
            title={driverId !== null ? "Vezi profilul soferului" : "Vezi profilul pasagerului"}
        >
            <div className="rating-card-avatar">
                {src
                    ? <img src={src} alt={initials} />
                    : <div className="rating-card-initials">{initials}</div>
                }
            </div>

            <div className="rating-card-body">
                <span className="rating-card-name">
                    {fullName}
                    {driverId !== null && <DriverBadge />}
                </span>
                <span className="stars" style={{ fontSize: "0.92rem" }}>
                    {Array.from({ length: rating.rating }, (_, i) =>
                        <Star key={`f${i}`} size={13} fill="#f5a623" stroke="#f5a623" />)}
                    {Array.from({ length: 5 - rating.rating }, (_, i) =>
                        <Star key={`e${i}`} size={13} fill="none"    stroke="#888"    />)}
                    <span className="stars-value">{rating.rating}.0</span>
                </span>
                {rating.description && <p className="rating-card-desc">{rating.description}</p>}
            </div>

            <ChevronRight size={16} style={{ flexShrink: 0, color: "var(--text-muted)", alignSelf: "center", opacity: 0.6 }} />
        </div>
    );
};

export default RatingCard;
