import { useState } from "react";
import { postRating, patchRating } from "../api/users.js";
import StarSelector from "./StarSelector.jsx";
import StatusMessage from "./ui/StatusMessage.jsx";

/**
 * Form for submitting or editing a rating.
 * Pass `existing` (rating object) to edit; omit for creation.
 */
const RatingForm = ({ driverId, passengerId, existing, onDone }) => {
    const [rating,      setRating]      = useState(existing?.rating ?? 5);
    const [description, setDescription] = useState(existing?.description ?? "");
    const [msg,         setMsg]         = useState(null);
    const [ok,          setOk]          = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMsg(null);
        try {
            if (existing) {
                await patchRating({ id: existing.id, rating, description });
            } else {
                await postRating({ driver_id: driverId, passenger_id: passengerId, rating, description });
            }
            setOk(true);
            setMsg(existing ? "Recenzie actualizata!" : "Recenzie adaugata!");
            setTimeout(() => onDone(), 700);
        } catch (err) {
            setOk(false);
            setMsg(err.response?.data?.detail ?? err.message);
        }
    };

    return (
        <form className="rating-form" onSubmit={handleSubmit}>
            <StarSelector value={rating} onChange={setRating} />
            <textarea
                className="rating-textarea"
                placeholder="Descrie experienta (optional)"
                value={description}
                onChange={e => setDescription(e.target.value)}
                maxLength={255}
            />
            <div className="btn-group" style={{ marginTop: "8px" }}>
                <button type="submit" className="avatar-btn avatar-btn-confirm">
                    {existing ? "Actualizeaza" : "Trimite"}
                </button>
                <button type="button" className="avatar-btn avatar-btn-cancel" onClick={() => onDone()}>
                    Anuleaza
                </button>
            </div>
            <StatusMessage ok={ok} msg={msg} style={{ margin: "6px 0 0" }} />
        </form>
    );
};

export default RatingForm;
