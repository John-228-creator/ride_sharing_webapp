import { useState } from "react";
import RegisterForm from "../components/RegisterForm.jsx";
import "../styles/AddPassenger.css";

const RegisterPage = () => {
    const [tab, setTab] = useState("passenger");

    return (
        <>
            <h1 className="form-page-title">Inregistrare</h1>

            <div className="register-tabs">
                <button
                    type="button"
                    className={`register-tab ${tab === "passenger" ? "register-tab-active" : ""}`}
                    onClick={() => setTab("passenger")}
                >
                    Pasager
                </button>

                <button
                    type="button"
                    className={`register-tab ${tab === "driver" ? "register-tab-active" : ""}`}
                    onClick={() => setTab("driver")}
                >
                    Sofer
                </button>
            </div>

            <RegisterForm isDriver={tab === "driver"} />
        </>
    );
};

export default RegisterPage;
