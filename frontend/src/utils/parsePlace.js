/**
 * parsePlace(label)
 *
 * Splits a full Nominatim display_name into { city, street }.
 *
 * Nominatim format (most common):
 *   "Street/POI, Neighbourhood, City, County, PostCode, Country"
 *
 * Strategy:
 *  - Split by ", "
 *  - Strip known administrative suffixes: postcodes, country, county/municipiu
 *  - First remaining item after the city = street (POI / street name)
 *  - If we can't determine a city, fall back gracefully
 */


export function parsePlace(label) {
    if (!label) return { city: "", street: "" };

    const parts = label.split(", ").map(p => p.trim()).filter(Boolean);
    if (parts.length === 1) return { city: parts[0], street: "" };

    // Filter out postcodes (e.g. "MD-2000", "700001", "RO-123456")
    const isPostcode = (s) => /^[A-Z]{0,3}-?\d{4,6}(-\d{3,4})?$/.test(s.replace(/\s/g, ""));

    // Filter out known country names (simple list   extend as needed)
    const countries = new Set([
        "Romania", "România", "Moldova", "Ukraine", "Ucraina",
        "Hungary", "Ungaria", "Bulgaria", "Serbia", "Poland", "Polonia",
    ]);

    // Words that indicate an administrative division (not a city name)
    const adminPrefixes = /^(Municipiul|Județul|Zona Metropolitana|Raionul|Oblast|Okrug)\b/i;

    const filtered = parts.filter(p => !isPostcode(p) && !countries.has(p));

    if (filtered.length === 0) {
        return {city: label, street: ""};
    }
    if (filtered.length === 1) {
        return {city: filtered[0], street: ""};
    }

    // Remove trailing admin divisions (keep removing until we find a real city)
    let tail = [...filtered];
    while (tail.length > 1 && adminPrefixes.test(tail[tail.length - 1])) {
        tail.pop();
    }

    // Last remaining item = city, everything before = street
    const city = tail[tail.length - 1];
    const street = tail.slice(0, tail.length - 1).join(", ");

    return { city, street };
}