import { Star } from "lucide-react";

/**
 * Read-only star rating display.
 * Props:
 *   rating  - number | null
 *   size    - icon size in px (default 14)
 *   showValue - whether to render the numeric value (default true)
 */
const Stars = ({ rating, size = 14, showValue = true }) => {
    if (rating === null || rating === undefined)
        return <span className="no-rating">Fara recenzii</span>;

    const full  = Math.round(rating);
    const empty = 5 - full;

    return (
        <span className="stars" style={{ fontSize: `${size * 0.94}px` }}>
            {Array.from({ length: full },  (_, i) => (
                <Star key={`f${i}`} size={size} fill="#f5a623" stroke="#f5a623" />
            ))}
            {Array.from({ length: empty }, (_, i) => (
                <Star key={`e${i}`} size={size} fill="none" stroke="#888" />
            ))}
            {showValue && <span className="stars-value">{rating.toFixed(1)}</span>}
        </span>
    );
};

export default Stars;
