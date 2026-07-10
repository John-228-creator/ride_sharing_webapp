import { Check, X } from "lucide-react";

/**
 * Renders a success or error message with icon.
 * Props: ok (bool|null), msg (string), style (optional)
 * When ok is null, renders nothing.
 */

const StatusMessage = ({ ok, msg, style = {}, className = "" }) => {
    if (ok === null || ok === undefined || !msg) return null;
    return (
        <p className={ok ? `success-msg ${className}` : `error-msg ${className}`} style={style}>
            <span className="icon-label">
                {ok ? <Check size={13} /> : <X size={13} />} {msg}
            </span>
        </p>
    );
};

export default StatusMessage;
