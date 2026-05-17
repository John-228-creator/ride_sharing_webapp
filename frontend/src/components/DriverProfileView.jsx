import { Mail } from "lucide-react";
import Stars from "./Stars.jsx";
import UserAvatar from "./ui/UserAvatar.jsx";
import RatingCard from "./RatingCard.jsx";

/** Star row with numeric count label. */
export const StarRow = ({ avg, count }) => {
    if (avg === null || avg === undefined)
        return <span className="no-rating">Fara recenzii</span>;
    return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
            <span style={{ fontWeight: 600, fontSize: "0.95rem", color: "var(--text)" }}>
                {avg.toFixed(1)}
            </span>
            <Stars rating={avg} size={14} showValue={false} />
            {count !== undefined && (
                <span className="stars-value">
                    ({count} {count === 1 ? "recenzie" : "recenzii"})
                </span>
            )}
        </span>
    );
};

/**
 * Shared driver profile layout used by ProfilePage and DriverProfilePage.
 * Props:
 *   driver          - driver object from API
 *   ratings         - array of rating objects
 *   avgRating       - number | null
 *   title           - page heading string
 *   infoCardActions - optional JSX at the bottom of the info card
 */
const DriverProfileView = ({ driver, ratings, avgRating, title, infoCardActions }) => (
    <>
        <h1 className="form-page-title">{title}</h1>

        {/* Banner */}
        <div className="profile-banner">
            <div className="profile-avatar">
                <UserAvatar
                    profile_picture={driver.profile_picture}
                    first_name={driver.first_name}
                    last_name={driver.last_name}
                />
            </div>
            <div>
                <h2 className="profile-name">{driver.first_name} {driver.last_name}</h2>
                {driver.email && (
                    <p className="profile-sub">
                        <span className="icon-label"><Mail size={13} /> {driver.email}</span>
                    </p>
                )}
                <p className="profile-sub">
                    <StarRow avg={avgRating} count={ratings.length} />
                </p>
            </div>
        </div>

        {/* Info card */}
        <div className="profile-info-card">
            {driver.phone_number && (
                <div className="profile-row"><span>Telefon</span><span>{driver.phone_number}</span></div>
            )}
            {driver.birth_date && (
                <div className="profile-row"><span>Data nasterii</span><span>{driver.birth_date}</span></div>
            )}
            {driver.age !== undefined && driver.age !== null && (
                <div className="profile-row"><span>Varsta</span><span>{driver.age} ani</span></div>
            )}
            <div className="profile-row"><span>Masina</span><span>{driver.car_model}</span></div>
            <div className="profile-row"><span>Culoare</span><span>{driver.car_color ?? "-"}</span></div>
            {infoCardActions && <div className="profile-actions">{infoCardActions}</div>}
        </div>

        {/* Ratings list */}
        <div style={{ margin: "0 5% 40px" }}>
            <h3 style={{ color: "var(--text)", marginBottom: "12px" }}>
                Recenzii ({ratings.length})
            </h3>
            {ratings.length === 0 && (
                <p className="page-status" style={{ margin: 0 }}>Nicio recenzie inca.</p>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {ratings.map(r => <RatingCard key={r.id} rating={r} />)}
            </div>
        </div>
    </>
);

export default DriverProfileView;
