import { useNavigate } from "react-router-dom";
import Stars from "./Stars.jsx";
import { getAvatarSrc, getInitials } from "../utils/avatar.js";

const DriverAvatar = ({ driver, avgRating, driverId }) => {
    const navigate = useNavigate();

    if (!driver) return <span className="driver-loading">Se incarca...</span>;

    const src      = getAvatarSrc(driver.profile_picture);
    const initials = getInitials(driver.first_name, driver.last_name);

    return (
        <div
            className="driver-mini"
            onClick={() => navigate(`/driver/${driverId}`)}
            title="Vezi profilul soferului"
        >
            <div className="driver-mini-avatar">
                {src
                    ? <img src={src} alt={initials} />
                    : <div className="driver-mini-initials">{initials}</div>
                }
            </div>
            <div className="driver-mini-info">
                <span className="driver-name driver-name-link">
                    {driver.first_name} {driver.last_name}
                </span>
                <Stars rating={avgRating} size={12} />
            </div>
        </div>
    );
};

export default DriverAvatar;
