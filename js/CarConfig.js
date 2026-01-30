// A library of "Arcade Tuned" car configurations
// TUNING NOTES:
// - Drag is low (0.3) for high visual speed.
// - Grip is high (7.0) for arcade cornering.
// - Final Drive is LOW (1.2 - 1.5) to compensate for massive wheel speed.

export const CarDatabase = {
    'civic_r': {
        name: "Hashi Sport (FWD)",
        mass: 1000,
        dragArea: 0.30,
        tireRadius: 0.3,
        gripCoeff: 7.0,
        rollingResist: 20,
        brakeForce: 20000,
        driveType: 'FWD',
        // TALLER GEARS: Notice the lower numbers
        gearRatios: [0, 3.2, 2.1, 1.5, 1.1, 0.9], 
        finalDrive: 1.4,    // Was 4.2 -> Lower means longer gears
        downforceCoeff: 2.0,
        torqueScale: 2.2
    },
    'miata': {
        name: "Mazda Roadster (RWD)",
        mass: 900,
        dragArea: 0.25,
        tireRadius: 0.28,
        gripCoeff: 6.5,
        rollingResist: 15,
        brakeForce: 18000,
        driveType: 'RWD',
        gearRatios: [0, 3.1, 1.9, 1.4, 1.0, 0.8],
        finalDrive: 1.3,    // Was 4.0
        downforceCoeff: 1.5,
        torqueScale: 1.8
    },
    'mustang': {
        name: "Muscle GT (RWD)",
        mass: 1500,
        dragArea: 0.35,
        tireRadius: 0.35,
        gripCoeff: 7.5,
        rollingResist: 25,
        brakeForce: 25000,
        driveType: 'RWD',
        gearRatios: [0, 2.8, 1.8, 1.3, 1.0, 0.7],
        finalDrive: 1.2,    // Was 3.5 -> Very long gears for high speed
        downforceCoeff: 2.5,
        torqueScale: 3.5
    }
};

// Base Torque Curve
// We moved the peak power higher (6000-8000) to reward revving out these long gears
export const BaseTorqueCurve = [
    [0, 250], [2000, 380], [4000, 500], [6000, 580], [8000, 550], [9500, 0]
];