import { useState } from "react";
import { Check, X } from "lucide-react";
import { postDriver } from "../api/users.js";
import AvatarPicker from "./AvatarPicker.jsx";

const AddDriverForm = () => {
    const [email,          setEmail]          = useState("");
    const [password,       setPassword]       = useState("");
    const [nume,           setNume]           = useState("");
    const [prenume,        setPrenume]        = useState("");
    const [phoneNumber,    setPhoneNumber]    = useState("");
    const [birthDate,      setBirthDate]      = useState("");
    const [carModel,       setCarModel]       = useState("");
    const [carColor,       setCarColor]       = useState("");
    const [profilePicture, setProfilePicture] = useState(null);

    const [success, setSuccess] = useState(null);
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await postDriver({
                email,
                password,
                first_name:      prenume,
                last_name:       nume,
                birth_date:      birthDate,
                phone_number:    phoneNumber,
                profile_picture: profilePicture,
                car_model:       carModel,
                car_color:       carColor || undefined,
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
            <form className="add-passenger-form" onSubmit={handleSubmit} id="add-driver-form">
                <AvatarPicker onChange={setProfilePicture} />

                <input required name="email"    placeholder="Email"  type="email"    value={email}    onChange={(e) => setEmail(e.target.value)} />
                <input required name="password" placeholder="Parola" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

                <div className="social-media-inputs">
                    <input required name="prenume" placeholder="Prenume" type="text" value={prenume} onChange={(e) => setPrenume(e.target.value)} />
                    <input required name="nume"    placeholder="Nume"    type="text" value={nume}    onChange={(e) => setNume(e.target.value)} />
                </div>

                <input required name="phone_number" placeholder="Telefon"       type="tel"  value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
                <input required name="birth_date"   placeholder="Zi de nastere" type="date" value={birthDate}   onChange={(e) => setBirthDate(e.target.value)} />

                <hr style={{ border: "1px solid #555", margin: "10px 0" }} />

                <input required name="car_model" placeholder="Model mașină (ex: Skoda Octavia)" type="text" value={carModel} onChange={(e) => setCarModel(e.target.value)} />
                <input          name="car_color" placeholder="Culoare mașină (opțional)"        type="text" value={carColor} onChange={(e) => setCarColor(e.target.value)} />
            </form>

            <button type="submit" className="add-passenger-form-button" form="add-driver-form">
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

export default AddDriverForm;
