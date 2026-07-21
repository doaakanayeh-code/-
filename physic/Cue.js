import { Vector3 } from './Vector3.js';

export class Cue {
    constructor() {
        this.angle = 0;
        this.maxVelocityImpulse = 6.0;
        this.chargeRatio = 0;
        this.hitOffset = 0;
        this.state = "HIDDEN";
    }

    updateAngle(targetAngle) {
        if (this.state === "HIDDEN") return;

        this.angle = targetAngle % (Math.PI * 2);
        if (this.angle < 0) this.angle += Math.PI * 2;
    }

    chargePower(amount) {
        if (this.state !== "AIMING") return;
        this.chargeRatio = Math.max(0, Math.min(this.chargeRatio + amount, 1.0));
    }

    setHitOffset(offset) {
        this.hitOffset = Math.max(-1, Math.min(1, offset));
    }

    show() {
        this.state = "AIMING";
        this.chargeRatio = 0;
    }

    reset() {
        this.chargeRatio = 0;
        this.hitOffset = 0;
        this.state = "HIDDEN";
    }

    getShotData(cueBall) {
        const impulseMagnitude = this.maxVelocityImpulse * this.chargeRatio;

        const impulseDirX = Math.cos(this.angle);
        const impulseDirZ = Math.sin(this.angle);

        const velocityImpulse = new Vector3(
            impulseDirX * impulseMagnitude,
            0,
            impulseDirZ * impulseMagnitude
        );

        const leverArm = this.hitOffset * cueBall.radius;
        
        let angularVelocityImpulse = 0;
        if (cueBall.momentOfInertia > 0) {
            angularVelocityImpulse = -(impulseMagnitude * leverArm) / cueBall.momentOfInertia;
        }

        return {
            velocityImpulse: velocityImpulse,
            angularVelocityImpulse: angularVelocityImpulse,
            chargePercentage: this.chargeRatio
        };
    }
}