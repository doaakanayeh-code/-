import { Vector3 } from './Vector3.js';

export class PhysicsBall {
    constructor(id, position, velocity = new Vector3(0, 0, 0)) {
        this.id = id;
        this.position = position.clone();
        this.position.y = 0;

        this.velocity = velocity.clone();
        
        this.type = "wood";
        
        this.radius = 0.0285;
        this.mass = 0.17;
        this.friction_coeff = 0.2;
        this.restitution = 0.95;
        
        this.angularVelocity = 0;
        this.angularVelocitySide = 0;
        this.angle = 0;
        
        this.rotation3D = new Vector3(0, 0, 0);
        this.rolling = false;
        
        this.totalForce = new Vector3(0, 0, 0);
        this.totalTorque = 0;
    }
    
    get IBody() {
        return (2 / 5) * this.mass * Math.pow(this.radius, 2);
    }

    get momentOfInertia() {
        return this.IBody;
    }

    integrate(dt) {
        if (dt <= 0) return;

        const acceleration = new Vector3(
            this.totalForce.x / this.mass,
            this.totalForce.y / this.mass,
            this.totalForce.z / this.mass
        );
        this.velocity.addTo(acceleration, dt);

        const angularAcceleration = this.totalTorque / this.momentOfInertia;
        this.angularVelocity += angularAcceleration * dt;

        this.position.addTo(this.velocity, dt);
        this.position.y = 0;

        this.angle += this.angularVelocity * dt;
        const TWO_PI = Math.PI * 2;
        this.angle %= TWO_PI;
        if (this.angle < 0) this.angle += TWO_PI;

        const rollX = -(this.velocity.z / this.radius) * dt;
        const rollZ = (this.velocity.x / this.radius) * dt;
        const spinY = (this.angularVelocity || 0) * dt;

        this.rotation3D.x += rollX;
        this.rotation3D.y += spinY;
        this.rotation3D.z += rollZ;

        this.rotation3D.x %= TWO_PI;
        this.rotation3D.y %= TWO_PI;
        this.rotation3D.z %= TWO_PI;

        this.totalForce.set(0, 0, 0);
        this.totalTorque = 0;
    }

    applyForce(forceVector) {
        this.totalForce.addTo(forceVector);
    }

    applyTorque(torqueScalar) {
        this.totalTorque += torqueScalar;
    }
}