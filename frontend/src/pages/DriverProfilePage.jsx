import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { getDriverById, getRatings } from "../api/users.js";
import DriverProfileView from "../components/DriverProfileView.jsx";
import "../styles/AddPassenger.css";
import "../styles/Routes.css";


const DriverProfilePage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [driver, setDriver] = useState(null);
    const [ratings, setRatings] = useState([]);
    const [avgRating, setAvgRating] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const driverId = parseInt(id);
        if (isNaN(driverId)) { setError("ID invalid."); setLoading(false); return; }

        Promise.all([
            getDriverById(driverId),
            getRatings({ driver_id: driverId }),
        ]).then(([driverRes, ratingsRes]) => {
            const d = driverRes.data.data;
            const list = ratingsRes.data.data ?? [];
            setDriver(d);
            setRatings(list);
            if (list.length > 0) {
                setAvgRating(list.reduce((s, r) => s + r.rating, 0) / list.length);
            }
        }).catch(err => {
            setError(err.response?.data?.detail ?? err.message);
        }).finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return <p className="page-status">Se incarca profilul...</p>;
    }
    if (error) {
        return <p className="error-msg" style={{textAlign: "center", marginTop: "60px"}}>{error}</p>;
    }
    if (!driver) {
        return <p className="page-status">Soferul nu a fost gasit.</p>;
    }

    return (
        <>
            <DriverProfileView driver={driver} ratings={ratings} avgRating={avgRating} title="Profil sofer" />
            <div style={{ textAlign: "center", marginBottom: "32px" }}>
                <button className="add-passenger-form-button btn-secondary" onClick={() => navigate(-1)}>
                    <ArrowLeft size={14} /> Inapoi
                </button>
            </div>
        </>
    );
};

export default DriverProfilePage;
