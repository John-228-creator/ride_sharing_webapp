import { useState } from "react";
import { postPassenger, postDriver } from "../api/users.js";
import AvatarPicker from "./AvatarPicker.jsx";
import StatusMessage from "./ui/StatusMessage.jsx";

/**
 * Unified registration form for both passengers and drivers.
 * Pass isDriver={true} to show the car fields and call the driver endpoint.
 */

const RegisterForm = ({ isDriver = false }) => {
    const formId = isDriver ? "register-driver-form" : "register-passenger-form";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [birthDate, setBirthDate] = useState("");
    const [carModel, setCarModel] = useState("");
    const [carColor, setCarColor] = useState("");
    const [profilePicture, setProfilePicture] = useState(null);

    const [ok, setOk] = useState(null);
    const [message, setMessage] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        const base = {
            email,
            password,
            first_name: firstName,
            last_name: lastName,
            birth_date: birthDate,
            phone_number: phoneNumber,
            profile_picture: profilePicture,
        };
        try {
            const res = isDriver
                ? await postDriver({ ...base, car_model: carModel, car_color: carColor || undefined })
                : await postPassenger(base);
            setMessage(res.data.message);
            setOk(true);
        } catch (err) {
            setMessage(err.response?.data?.detail ?? err.message);
            setOk(false);
        }
    };

    return (
        <>
            <form className="add-passenger-form" onSubmit={handleSubmit} id={formId}>
                <AvatarPicker onChange={setProfilePicture} />

                <input
                    required
                    name="email"
                    placeholder="Email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                />
                <input
                    required
                    name="password"
                    placeholder="Parola"
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                />

                <div className="social-media-inputs">
                    <input
                        required
                        name="prenume"
                        placeholder="Prenume"
                        type="text"
                        value={firstName}
                        onChange={e => setFirstName(e.target.value)}
                    />
                    <input
                        required
                        name="nume"
                        placeholder="Nume"
                        type="text"
                        value={lastName}
                        onChange={e => setLastName(e.target.value)}
                    />
                </div>

                <input
                    required
                    name="phone_number"
                    placeholder="Telefon"
                    type="tel"
                    value={phoneNumber}
                    onChange={e => setPhoneNumber(e.target.value)}
                />
                <input
                    required
                    name="birth_date"
                    placeholder="Zi de nastere"
                    type="date"
                    value={birthDate}
                    onChange={e => setBirthDate(e.target.value)}
                />

                {isDriver && (
                    <>
                        <hr style={{ border: "1px solid #555", margin: "10px 0" }} />
                        <input
                            required
                            name="car_model"
                            placeholder="Model masina (ex: Skoda Octavia)"
                            type="text"
                            value={carModel}
                            onChange={e => setCarModel(e.target.value)}
                        />
                        <input
                            name="car_color"
                            placeholder="Culoare masina (optional)"
                            type="text"
                            value={carColor}
                            onChange={e => setCarColor(e.target.value)}
                        />
                    </>
                )}
            </form>

            <button type="submit" className="add-passenger-form-button" form={formId}>
                Inregistrare
            </button>

            <StatusMessage ok={ok} msg={message} style={{ marginTop: 8 }} />
        </>
    );
};

export default RegisterForm;
