import { useNavigate } from "react-router-dom";
import { Car, Mail, Phone, ChevronRight } from "lucide-react";
import { getAvatarSrc } from "../utils/avatar.js";
import usePassengerWithDriver from "../hooks/usePassengerWithDriver.js";


const DriverBadge = () => (
    <span className="icon-label" style={{
        marginLeft: "8px", fontSize: "0.72rem", fontWeight: 600,
        color: "var(--primary)",
        background: "color-mix(in srgb, var(--primary) 12%, transparent)",
        border: "1px solid color-mix(in srgb, var(--primary) 30%, transparent)",
        borderRadius: "4px", padding: "1px 6px", verticalAlign: "middle",
    }}>
        <Car size={11} /> Sofer
    </span>
);

/** Shows one passenger's details inside the driver's reservations list. */
const PassengerReservationCard = ({ passengerId }) => {
    const navigate = useNavigate();
    const { passenger, driverId, loading } = usePassengerWithDriver(passengerId);

    const handleClick = () => {
        if (driverId !== null) navigate(`/driver/${driverId}`);
        else                   navigate(`/passenger/${passengerId}`);
    };

    if (loading) return (
        <div className="route-card">
            <p className="page-status" style={{ margin: 0 }}>Se incarca...</p>
        </div>
    );

    if (!passenger) return (
        <div className="route-card">
            <p className="page-status" style={{ margin: 0, color: "#f87171" }}>
                Pasager #{passengerId} - date indisponibile
            </p>
        </div>
    );

    const src = getAvatarSrc(passenger.profile_picture);

    return (
        <div
            className="route-card"
            style={{ flexDirection: "row", alignItems: "center", gap: "18px", cursor: "pointer" }}
            onClick={handleClick}
            title={driverId !== null ? "Vezi profilul soferului" : "Vezi profilul pasagerului"}
        >
            {/* Avatar */}
            <div style={{ flexShrink: 0 }}>
                {src ? (
                    <img
                        src={src}
                        alt="avatar"
                        style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--primary)" }}
                    />
                ) : (
                    <div style= {{
                        width: 56, height: 56, borderRadius: "50%", background: "var(--primary)",
                        color: "#fff", fontSize: "1.25rem", fontWeight: 700, display: "flex",
                        alignItems: "center", justifyContent: "center", letterSpacing: "1px"
                    }}
                    >
                        {passenger.first_name?.[0]}{passenger.last_name?.[0]}
                    </div>
                )}
            </div>

            {/* Details */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
                <span style={{ color: "var(--text)", fontWeight: 600, fontSize: "1rem" }}>
                    {passenger.first_name} {passenger.last_name}
                    {driverId !== null && <DriverBadge />}
                </span>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }} className="icon-label">
                    <Mail size={13} /> {passenger.email}
                </span>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }} className="icon-label">
                    <Phone size={13} /> {passenger.phone_number}
                </span>
            </div>

            {/* Age badge */}
            <div style={{
                flexShrink: 0, background: "var(--surface-2)", border: "1px solid var(--border)",
                borderRadius: "var(--radius)", padding: "6px 14px", textAlign: "center"
            }}
            >
                <div style={{ color: "var(--text)", fontWeight: 700, fontSize: "1.1rem" }}>{passenger.age}</div>
                <div style={{ color: "var(--text-muted)", fontSize: "0.72rem", marginTop: "1px" }}>ani</div>
            </div>

            <ChevronRight size={16} style={{ flexShrink: 0, color: "var(--text-muted)", opacity: 0.6, alignSelf: "center" }} />
        </div>
    );
};

export default PassengerReservationCard;
