import { BaseTorqueCurve } from './CarConfig.js';

export class Car {
    constructor(x, y, config) {
        this.pos = { x: x, y: y };
        this.vel = { x: 0, y: 0 };
        this.heading = 0; 
        
        // Load the specific car stats
        this.config = config; 
        
        // State
        this.rpm = 1000;
        this.gear = 1;
        this.throttle = 0;
        this.brake = 0;
        this.steer = 0;
    }

    getSpeed() {
        return Math.sqrt(this.vel.x**2 + this.vel.y**2);
    }

    // Interpolate Torque from the curve
    getEngineTorque(rpm) {
        // Interpolate Base Curve
        let torque = 0;
        for (let i = 0; i < BaseTorqueCurve.length - 1; i++) {
            let [r1, t1] = BaseTorqueCurve[i];
            let [r2, t2] = BaseTorqueCurve[i+1];
            if (rpm >= r1 && rpm <= r2) {
                let t = (rpm - r1) / (r2 - r1);
                torque = t1 + t * (t2 - t1);
                break;
            }
        }
        // Apply Car Specific Multiplier
        return torque * this.config.torqueScale;
    }

    update(dt) {
        const C = this.config; // Short alias for readability
        const speed = this.getSpeed();

        // 1. DRIVETRAIN
        const wheelCirc = 2 * Math.PI * C.tireRadius;
        const wheelRPM = (speed * 60) / wheelCirc;
        this.rpm = wheelRPM * C.gearRatios[this.gear] * C.finalDrive;
        
        if (this.rpm < 800) this.rpm = 800; 
        
        // Auto Shift
        if (this.rpm > 7200 && this.gear < 5) this.gear++;
        if (this.rpm < 3500 && this.gear > 1) this.gear--;

        // Drive Force
        const engineTorque = this.getEngineTorque(this.rpm);
        const wheelTorque = engineTorque * C.gearRatios[this.gear] * C.finalDrive;
        let driveForce = (wheelTorque / C.tireRadius) * this.throttle;

        // 2. RESISTANCES
        const dragForce = 0.5 * 1.225 * C.dragArea * (speed * speed);
        const rollForce = C.rollingResist;

        // 3. TRACTION
        const downforce = C.downforceCoeff * (speed * speed);
        const normalForce = (C.mass * 9.81) + downforce;
        const maxTireGrip = normalForce * C.gripCoeff;

        let longForce = driveForce - (this.brake * C.brakeForce);

        // Steering Physics (Adjusted for high speed)
        const turnRate = this.steer * (1.8 / (1 + speed/60)); 
        this.heading += turnRate * dt;

        const cos = Math.cos(this.heading);
        const sin = Math.sin(this.heading);
        
        const localVelLat  = this.vel.x * -sin + this.vel.y * cos;
        const requiredLatForce = -(localVelLat * C.mass) / dt;

        // Combine & Clamp
        const currentTotalForce = Math.sqrt(longForce**2 + requiredLatForce**2);

        let actualLatForce = requiredLatForce;
        if (currentTotalForce > maxTireGrip) {
            const scale = maxTireGrip / currentTotalForce;
            longForce *= scale;
            actualLatForce = requiredLatForce * scale;
        }

        // 4. INTEGRATION
        let fx = (longForce * cos) - (actualLatForce * sin);
        let fy = (longForce * sin) + (actualLatForce * cos);
        
        if (speed > 0.1) {
            fx -= (this.vel.x / speed) * (dragForce + rollForce);
            fy -= (this.vel.y / speed) * (dragForce + rollForce);
        }

        this.vel.x += (fx / C.mass) * dt;
        this.vel.y += (fy / C.mass) * dt;
        this.pos.x += this.vel.x * dt;
        this.pos.y += this.vel.y * dt;
    }
}