import { Star } from "lucide-react";

/** Interactive 1-5 star selector used in rating forms. */

const StarSelector = ({ value, onChange }) => (
    <div className="star-selector">
        {[1, 2, 3, 4, 5].map(n => (
            <span
                key={n}
                className={`star ${n <= value ? "star-on" : "star-off"}`}
                onClick={() => onChange(n)}
            >
                <Star
                    size={24}
                    fill={n <= value ? "#f5a623" : "none"}
                    stroke={n <= value ? "#f5a623" : "#888"}
                />
            </span>
        ))}
    </div>
);

export default StarSelector;
