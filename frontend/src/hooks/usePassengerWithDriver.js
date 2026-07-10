import { useState, useEffect } from "react";
import { getPassengerById, getDriverByPassengerId } from "../api/users.js";

/**
 * Resolves a passenger record and checks whether they are also a driver.
 *
 * Returns { passenger, driverId, loading }
 *   passenger - PassengerOut | null
 *   driverId - Driver PK | null  (null means not a driver)
 *   loading - boolean
 */

const usePassengerWithDriver = (passengerId) => {
    const [passenger, setPassenger] = useState(null);
    const [driverId,  setDriverId]  = useState(null);
    const [loading,   setLoading]   = useState(true);

    useEffect(() => {
        if (!passengerId) { setLoading(false); return; }

        Promise.all([
            getPassengerById(passengerId),
            getDriverByPassengerId(passengerId).catch(() => null),
        ]).then(([pasRes, drvRes]) => {
            setPassenger(pasRes.data.data);
            if (drvRes) {
                setDriverId(drvRes.data.data?.driver_id ?? drvRes.data.data?.id ?? null);
            }
        }).catch(() => setPassenger(null))
          .finally(() => setLoading(false));
    }, [passengerId]);

    return { passenger, driverId, loading };
};

export default usePassengerWithDriver;
