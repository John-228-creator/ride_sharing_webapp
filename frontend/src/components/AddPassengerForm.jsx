import { useState } from "react";
import { Check, X } from "lucide-react";
import { postPassenger } from "../api/users.js";
import AvatarPicker from "./AvatarPicker.jsx";

const AddPassengerForm = () => {
    const [email,          setEmail]          = useState("");
    const [password,       setPassword]       = useState("");
    const [nume,           setNume]           = useState("");
    const [prenume,        setPrenume]        = useState("");
    const [phoneNumber,    setPhoneNumber]    = useState("");
    const [birthDate,      setBirthDate]      = useState("");
    const [profilePicture, setProfilePicture] = useState(null);

    const [success, setSuccess] = useState(null);
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await postPassenger({
                email,
                password,
                first_name:      prenume,
                last_name:       nume,
                birth_date:      birthDate,
                phone_number:    phoneNumber,
                profile_picture: profilePicture,
            });
            setMessage(res.data.message);
            setSuccess(true);
        } catch (error) {
            setMessage(error.response?.data?.detail ?? error.message);
            setSuccess(false);
        }
    };

    return (
        <>
            <form className="add-passenger-form" onSubmit={handleSubmit} id="add-passenger-form">
                <AvatarPicker onChange={setProfilePicture} />
                <input required name="email"    placeholder="Email"  type="email"    value={email}    onChange={(e) => setEmail(e.target.value)} />
                <input required name="password" placeholder="Parola" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <div className="social-media-inputs">
                    <input required name="prenume" placeholder="Prenume" type="text" value={prenume} onChange={(e) => setPrenume(e.target.value)} />
                    <input required name="nume"    placeholder="Nume"    type="text" value={nume}    onChange={(e) => setNume(e.target.value)} />
                </div>
                <input required name="phone_number" placeholder="Telefon"       type="tel"  value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
                <input required name="birth_date"   placeholder="Zi de nastere" type="date" value={birthDate}   onChange={(e) => setBirthDate(e.target.value)} />
            </form>

            <button type="submit" className="add-passenger-form-button" form="add-passenger-form">
                Înregistrare
            </button>

            {success !== null && (
                <h2 className={success ? "success-msg" : "error-msg"}>
                    {success ? <span className="icon-label"><Check size={13} /> {message}</span> : <span className="icon-label"><X size={13} /> {message}</span>}
                </h2>
            )}
        </>
    );
};

export default AddPassengerForm;
