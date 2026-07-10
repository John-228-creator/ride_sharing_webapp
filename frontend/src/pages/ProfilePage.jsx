import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    getPassengerById, patchPassenger, deletePassenger,
    getDriverById, patchDriver, deleteDriver,
    postDriverFromPassenger, getRatings,
} from "../api/users.js";
import { getStoredAuth, isDriver, isPassenger } from "../utils/auth.js";
import { Mail, Trash2 } from "lucide-react";
import AvatarPicker from "../components/AvatarPicker.jsx";
import RatingCard from "../components/RatingCard.jsx";
import DriverProfileView, { StarRow } from "../components/DriverProfileView.jsx";
import UserAvatar from "../components/ui/UserAvatar.jsx";
import StatusMessage from "../components/ui/StatusMessage.jsx";
import "../styles/AddPassenger.css";
import "../styles/Routes.css";

// Shared edit fields used for both passenger and driver edit forms
const ProfileEditFields = ({ firstName, setFirstName, lastName, setLastName, phone, setPhone, birthDate, setBirthDate, password, setPassword }) => (
    <>
        <div className="social-media-inputs">
            <input
                placeholder="Prenume"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
            />
            <input
                placeholder="Nume"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
            />
        </div>
        <input
            placeholder="Telefon"
            value={phone}
            onChange={e => setPhone(e.target.value)}
        />
        <input
            type="date"
            value={birthDate}
            onChange={e => setBirthDate(e.target.value)}
        />
        <input
            type="password"
            placeholder="Parola noua (optional)"
            value={password}
            onChange={e => setPassword(e.target.value)}
        />
    </>
);

const ProfilePage = () => {
    const navigate = useNavigate();
    const { passengerId, driverId } = getStoredAuth();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [ratings, setRatings] = useState([]);
    const [avgRating, setAvgRating] = useState(null);

    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phone, setPhone] = useState("");
    const [birthDate, setBirthDate] = useState("");
    const [password, setPassword] = useState("");
    const [carModel, setCarModel] = useState("");
    const [carColor, setCarColor] = useState("");
    const [newPic, setNewPic] = useState(null);
    const [clearPic, setClearPic] = useState(false);

    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [upgCarModel, setUpgCarModel] = useState("");
    const [upgCarColor, setUpgCarColor] = useState("");

    const [actionMsg, setActionMsg] = useState(null);
    const [actionOk, setActionOk]  = useState(null);

    const loadProfile = async () => {
        setLoading(true);
        try {
            if ( isDriver() ) {
                const [driverRes, ratingsRes] = await Promise.all([
                    getDriverById(driverId),
                    getRatings({ driver_id: driverId }),
                ]);
                const d = driverRes.data.data;
                const list = ratingsRes.data.data ?? [];

                setProfile(d);
                setRatings(list);
                setAvgRating(list.length > 0 ? list.reduce((s, r) => s + r.rating, 0) / list.length : null);
                setFirstName(d.first_name);
                setLastName(d.last_name);
                setPhone(d.phone_number);
                setBirthDate(d.birth_date);
                setCarModel(d.car_model);
                setCarColor(d.car_color ?? "");

            } else {
                const res = await getPassengerById(passengerId);
                const p = res.data.data;

                setProfile(p);
                setFirstName(p.first_name);
                setLastName(p.last_name);
                setPhone(p.phone_number);
                setBirthDate(p.birth_date);
            }
        } catch (err) {
            setActionMsg(err.response?.data?.detail ?? err.message);
            setActionOk(false);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!passengerId) {
            navigate("/login");
            return;
        }
        loadProfile();
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        setActionMsg(null);
        try {
            const common = {
                id: passengerId,
                first_name: firstName,
                last_name: lastName,
                phone_number: phone,
                birth_date: birthDate,
                ...(password ? { password } : {}),
                ...(clearPic ? { clear_picture: true } : {}),
                ...(newPic ? { profile_picture: newPic } : {}),
            };
            if ( isDriver() ) {
                await patchDriver({...common, car_model: carModel, car_color: carColor || undefined});
            }
            else {
                await patchPassenger(common);
            }

            setActionOk(true);
            setActionMsg("Profil actualizat cu succes.");
            setEditing(false);
            setPassword("");
            loadProfile();

        } catch (err) {
            setActionOk(false);
            setActionMsg(err.response?.data?.detail ?? err.message);
        }
    };

    const handleDelete = async () => {
        if (!window.confirm("Esti sigur ca vrei sa stergi contul?")) return;
        try {
            if ( isDriver() ) {
                await deleteDriver(passengerId);
            }
            else {
                await deletePassenger(passengerId);
            }

            localStorage.clear();
            window.dispatchEvent(new Event("authChanged"));
            navigate("/");
        } catch (err) {
            setActionOk(false);
            setActionMsg(err.response?.data?.detail ?? err.message);
        }
    };

    const handleUpgrade = async (e) => {
        e.preventDefault();
        setActionMsg(null);
        try {
            await postDriverFromPassenger({
                passenger_id: passengerId,
                car_model: upgCarModel,
                car_color: upgCarColor || undefined }
            );

            setActionOk(true);
            setActionMsg("Cont actualizat la sofer! Te rugam sa te reconectezi.");
            setUpgradeOpen(false);
        } catch (err) {
            setActionOk(false);
            setActionMsg(err.response?.data?.detail ?? err.message);
        }
    };

    // Shared picture controls for edit mode
    const PictureControls = () => (
        <>
            <AvatarPicker onChange={f => {
                setNewPic(f);
                setClearPic(false);
            }}
            />
            {profile.profile_picture && !newPic && !clearPic && (
                <button
                    type="button"
                    className="avatar-btn avatar-btn-cancel"
                    style={{ marginTop: "6px" }}
                    onClick={() => { setClearPic(true); setNewPic(null); }}
                >
                    <span className="icon-label"><Trash2 size={13} /> Sterge fotografia</span>
                </button>
            )}
            {clearPic && (
                <button
                    type="button"
                    className="avatar-btn avatar-btn-change"
                    style={{ marginTop: "6px" }}
                    onClick={() => setClearPic(false)}
                >
                    Anuleaza stergerea
                </button>
            )}
        </>
    );

    if (loading) {
        return <p className="page-status">Se incarca profilul...</p>;
    }
    if (!profile) {
        return <p className="page-status error-msg">Nu s-a putut incarca profilul.</p>;
    }

    // Driver view
    if (isDriver()) {
        if (!editing) {
            return (
                <>
                    <DriverProfileView
                        driver={profile}
                        ratings={ratings}
                        avgRating={avgRating}
                        title="Profilul meu"
                        infoCardActions={
                            <div className="profile-actions">
                                <button
                                    className="update-passenger-button"
                                    onClick={() => setEditing(true)}
                                >
                                    Editeaza
                                </button>
                                <button
                                    className="delete-passenger-button"
                                    onClick={handleDelete}
                                >
                                    Sterge cont
                                </button>
                            </div>
                        }
                    />
                    <StatusMessage ok={actionOk} msg={actionMsg} />
                </>
            );
        }

        return (
            <>
                <h1 className="form-page-title">Profilul meu</h1>

                <div className="profile-banner">
                    <div className="profile-avatar">
                        <UserAvatar
                            profile_picture={profile.profile_picture}
                            first_name={profile.first_name}
                            last_name={profile.last_name}
                        />
                    </div>
                    <div>
                        <h2 className="profile-name">{profile.first_name} {profile.last_name}</h2>
                        {profile.email && <p className="profile-sub"><span className="icon-label"><Mail size={13} /> {profile.email}</span></p>}
                        <p className="profile-sub"><StarRow avg={avgRating} count={ratings.length} /></p>
                    </div>
                </div>

                <form className="add-passenger-form" onSubmit={handleSave} id="profile-edit-form">
                    <PictureControls />
                    <ProfileEditFields
                        firstName={firstName} setFirstName={setFirstName}
                        lastName={lastName}   setLastName={setLastName}
                        phone={phone}         setPhone={setPhone}
                        birthDate={birthDate} setBirthDate={setBirthDate}
                        password={password}   setPassword={setPassword}
                    />
                    <input
                        placeholder="Model masina"
                        value={carModel}
                        onChange={e => setCarModel(e.target.value)}
                    />
                    <input
                        placeholder="Culoare masina"
                        value={carColor}
                        onChange={e => setCarColor(e.target.value)}
                    />
                </form>
                <div className="form-btn-row">
                    <button
                        type="submit"
                        form="profile-edit-form"
                        className="add-passenger-form-button"
                    >
                        Salveaza
                    </button>

                    <button
                        type="button"
                        className="add-passenger-form-button btn-secondary"
                        onClick={() => setEditing(false)}
                    >
                        Anuleaza
                    </button>
                </div>

                <div style={{ margin: "0 5% 40px" }}>
                    <h3 style={{ color: "var(--text)", marginBottom: "12px" }}>Recenzii ({ratings.length})</h3>
                    {ratings.length === 0 && <p className="page-status" style={{ margin: 0 }}>Nicio recenzie inca.</p>}
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {ratings.map(r => <RatingCard key={r.id} rating={r} />)}
                    </div>
                </div>

                <StatusMessage ok={actionOk} msg={actionMsg} />
            </>
        );
    }

    // Passenger view
    return (
        <>
            <h1 className="form-page-title">Profilul meu</h1>

            <div className="profile-banner">
                <div className="profile-avatar">
                    <UserAvatar
                        profile_picture={profile.profile_picture}
                        first_name={profile.first_name}
                        last_name={profile.last_name}
                    />
                </div>
                <div>
                    <h2 className="profile-name">{profile.first_name} {profile.last_name}</h2>
                    <p className="profile-sub"><span className="icon-label"><Mail size={13} /> {profile.email}</span></p>
                    <p className="profile-sub">Pasager</p>
                </div>
            </div>

            {!editing ? (
                <div className="profile-info-card">
                    <div className="profile-row"><span>Telefon</span><span>{profile.phone_number}</span></div>
                    <div className="profile-row"><span>Data nasterii</span><span>{profile.birth_date}</span></div>
                    <div className="profile-row"><span>Varsta</span><span>{profile.age} ani</span></div>
                    <div className="profile-actions">
                        <button
                            className="update-passenger-button"
                            onClick={() => setEditing(true)}
                        >
                            Editeaza
                        </button>

                        <button
                            className="delete-passenger-button"
                            onClick={handleDelete}
                        >
                            Sterge cont
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <form className="add-passenger-form" onSubmit={handleSave} id="profile-edit-form">
                        <PictureControls />
                        <ProfileEditFields
                            firstName={firstName} setFirstName={setFirstName}
                            lastName={lastName}   setLastName={setLastName}
                            phone={phone}         setPhone={setPhone}
                            birthDate={birthDate} setBirthDate={setBirthDate}
                            password={password}   setPassword={setPassword}
                        />
                    </form>
                    <div className="form-btn-row">
                        <button
                            type="submit"
                            form="profile-edit-form"
                            className="add-passenger-form-button"
                        >
                            Salveaza
                        </button>
                        <button
                            type="button"
                            className="add-passenger-form-button btn-secondary"
                            onClick={() => setEditing(false)}
                        >
                            Anuleaza
                        </button>
                    </div>
                </>
            )}

            {isPassenger() && (
                <div className="upgrade-section">
                    <h3>Vrei sa devii sofer?</h3>
                    {!upgradeOpen ? (
                        <button className="add-passenger-button" onClick={() => setUpgradeOpen(true)}>
                            Devino Sofer
                        </button>
                    ) : (
                        <>
                            <form className="add-passenger-form" onSubmit={handleUpgrade} id="upgrade-form">
                                <input
                                    required
                                    placeholder="Model masina"
                                    value={upgCarModel}
                                    onChange={e => setUpgCarModel(e.target.value)}
                                />
                                <input
                                    placeholder="Culoare masina (optional)"
                                    value={upgCarColor}
                                    onChange={e => setUpgCarColor(e.target.value)}
                                />
                            </form>
                            <div className="form-btn-row">
                                <button
                                    type="submit"
                                    form="upgrade-form"
                                    className="add-passenger-form-button"
                                >
                                    Confirma
                                </button>

                                <button
                                    type="button"
                                    className="add-passenger-form-button btn-secondary"
                                    onClick={() => setUpgradeOpen(false)}
                                >
                                    Anuleaza
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}

            <StatusMessage ok={actionOk} msg={actionMsg} />
        </>
    );
};

export default ProfilePage;
