import { useState, useEffect } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { getPassengerById } from "../api/users.js";
import UserAvatar from "../components/ui/UserAvatar.jsx";
import "../styles/AddPassenger.css";
import "../styles/Routes.css";


const PassengerProfilePage = () => {
    const { id }   = useParams();
    const navigate = useNavigate();

    const [passenger, setPassenger] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const passengerId = parseInt(id);
        if (isNaN(passengerId)) {
            setError("ID invalid.");
            setLoading(false);
            return;
        }
        getPassengerById(passengerId)
            .then(res => setPassenger(res.data.data))
            .catch(err => setError(err.response?.data?.detail ?? err.message))
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return <p className="page-status">Se incarca profilul...</p>;
    }
    if (error) {
        return <p className="error-msg" style={{textAlign: "center", marginTop: "60px"}}>{error}</p>;
    }
    if (!passenger) {
        return <p className="page-status">Pasagerul nu a fost gasit.</p>;
    }

    return (
        <>
            <h1 className="form-page-title">Profil pasager</h1>

            <div className="profile-banner">
                <div className="profile-avatar">
                    <UserAvatar
                        profile_picture={passenger.profile_picture}
                        first_name={passenger.first_name}
                        last_name={passenger.last_name}
                    />
                </div>
                <div>
                    <h2 className="profile-name">{passenger.first_name} {passenger.last_name}</h2>
                    {passenger.email && (
                        <p className="profile-sub"><span className="icon-label"><Mail size={13} /> {passenger.email}</span></p>
                    )}
                </div>
            </div>

            <div className="profile-info-card">
                {passenger.phone_number && (
                    <div className="profile-row"><span>Telefon</span><span>{passenger.phone_number}</span></div>
                )}
                {passenger.birth_date && (
                    <div className="profile-row"><span>Data nasterii</span><span>{passenger.birth_date}</span></div>
                )}
                {passenger.age !== undefined && passenger.age !== null && (
                    <div className="profile-row"><span>Varsta</span><span>{passenger.age} ani</span></div>
                )}
            </div>

            <div style={{ textAlign: "center", marginBottom: "32px" }}>
                <button className="add-passenger-form-button btn-secondary" onClick={() => navigate(-1)}>
                    <ArrowLeft size={14} /> Inapoi
                </button>
            </div>
        </>
    );
};

export default PassengerProfilePage;
