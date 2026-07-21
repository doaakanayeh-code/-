export class PhysicsLaws {
    static newtonsSecondLaw(m, a) {
        return m * a;
    }

    static acceleration(F, m) {
        if (m === 0) return 0;
        return F / m;
    }

    static accelerationFromVector(force, mass) {
        if (mass === 0) return force.clone().multiplyScalar(0);
        return force.clone().divideScalar(mass);
    }

    static position(x0, v0, a, t) {
        return x0 + v0 * t + 0.5 * a * t * t;
    }

    static velocity(v0, a, t) {
        return v0 + a * t;
    }

    static velocitySquared(v0, a, dx) {
        return v0 * v0 + 2 * a * dx;
    }

    static normalForce(m, g = 9.81) {
        return m * g;
    }

    static frictionForce(mu, N) {
        return mu * N;
    }

    static frictionAcceleration(mu, g = 9.81) {
        return mu * g;
    }

    static velocityAfterFriction(v0, mu, dt, g = 9.81) {
        const deltaV = mu * g * dt;
        const absV = Math.abs(v0);
        if (absV <= deltaV) return 0;
        return (absV - deltaV) * Math.sign(v0);
    }

    static stoppingDistance(v0, mu, g = 9.81) {
        if (mu === 0) return Infinity;
        return (v0 * v0) / (2 * mu * g);
    }

    static stoppingTime(v0, mu, g = 9.81) {
        if (mu === 0) return Infinity;
        return v0 / (mu * g);
    }

    static distance(x1, z1, x2, z2) {
        const dx = x2 - x1;
        const dz = z2 - z1;
        return Math.sqrt(dx * dx + dz * dz);
    }

    static isColliding(distance, r1, r2) {
        return distance < r1 + r2;
    }

    static penetrationDepth(distance, r1, r2) {
        const overlap = r1 + r2 - distance;
        return Math.max(0, overlap);
    }

    static unitVector(dx, dz) {
        const length = Math.sqrt(dx * dx + dz * dz);
        if (length === 0) return { x: 0, z: 0 };
        return { x: dx / length, z: dz / length };
    }

    static dot(ax, az, bx, bz) {
        return ax * bx + az * bz;
    }

    static relativeVelocityNormal(v1x, v1z, v2x, v2z, nx, nz) {
        const vrelx = v2x - v1x;
        const vrelz = v2z - v1z;
        return this.dot(vrelx, vrelz, nx, nz);
    }

    static combinedRestitution(e1, e2) {
        return (e1 + e2) / 2;
    }

    static impulseScalar(restitution, vreln, m1, m2) {
        if (vreln >= 0) return 0;
        const numerator = -(1 + restitution) * vreln;
        const denominator = (1 / m1) + (1 / m2);
        return numerator / denominator;
    }

    static velocityAfterCollision(v1x, v1z, impulse, mass, nx, nz) {
        const deltaVx = (impulse / mass) * nx;
        const deltaVz = (impulse / mass) * nz;
        return {
            x: v1x - deltaVx,
            z: v1z - deltaVz
        };
    }

    static exchangeVelocities(v1, v2) {
        return { v1: v2, v2: v1 };
    }

    static momentum(mass, velocity) {
        return mass * velocity;
    }

    static momentumVector(mass, vx, vz) {
        return { x: mass * vx, z: mass * vz };
    }

    static kineticEnergy(mass, speed) {
        return 0.5 * mass * speed * speed;
    }

    static kineticEnergyFromVector(mass, vx, vz) {
        const speedSq = vx * vx + vz * vz;
        return 0.5 * mass * speedSq;
    }

    static conserveMomentum(m1, v1_before, m2, v2_before, v1_after, v2_after) {
        const before = m1 * v1_before + m2 * v2_before;
        const after = m1 * v1_after + m2 * v2_after;
        return Math.abs(before - after) < 1e-6;
    }

    static energyLossRatio(E_before, E_after) {
        if (E_before === 0) return 1;
        return E_after / E_before;
    }

    static momentOfInertiaSolidSphere(mass, radius) {
        return (2 / 5) * mass * radius * radius;
    }

    static momentOfInertiaHollowSphere(mass, radius) {
        return (2 / 3) * mass * radius * radius;
    }

    static torque(radius, force) {
        return radius * force;
    }

    static angularAcceleration(torque, momentOfInertia) {
        if (momentOfInertia === 0) return 0;
        return torque / momentOfInertia;
    }

    static updateAngularVelocity(omega0, alpha, dt) {
        return omega0 + alpha * dt;
    }

    static updateAngle(theta0, omega, dt) {
        return theta0 + omega * dt;
    }

    static rotationalKineticEnergy(momentOfInertia, angularVelocity) {
        return 0.5 * momentOfInertia * angularVelocity * angularVelocity;
    }

    static isPureRolling(linearSpeed, angularVelocity, radius) {
        const rollingSpeed = Math.abs(angularVelocity) * radius;
        return Math.abs(linearSpeed - rollingSpeed) < 0.001;
    }

    static totalRollingEnergy(mass, linearSpeed) {
        return (7 / 10) * mass * linearSpeed * linearSpeed;
    }

    static dragForce(rho, Cd, A, v) {
        return 0.5 * rho * Cd * A * v * v;
    }

    static airDensitySeaLevel() {
        return 1.225;
    }

    static airDensityAtAltitude(altitude) {
        return 1.225 * Math.exp(-altitude / 8000);
    }

    static crossSectionalArea(radius) {
        return Math.PI * radius * radius;
    }

    static weight(mass, g = 9.81) {
        return mass * g;
    }

    static gravitationalPotentialEnergy(mass, g, height) {
        return mass * g * height;
    }

    static reflectX(vx, restitution = 0.95) {
        return -vx * restitution;
    }

    static reflectZ(vz, restitution = 0.95) {
        return -vz * restitution;
    }

    static reflectVector(vx, vz, nx, nz, restitution = 1) {
        const vdotn = this.dot(vx, vz, nx, nz);
        return {
            x: (vx - 2 * vdotn * nx) * restitution,
            z: (vz - 2 * vdotn * nz) * restitution
        };
    }

    static reflectionAngle(incidentAngle) {
        return Math.PI - incidentAngle;
    }

    static circleEquation(x, z, xc, zc, R) {
        const dx = x - xc;
        const dz = z - zc;
        return dx * dx + dz * dz - R * R;
    }

    static pointOnCircle(xc, zc, R, angle) {
        return {
            x: xc + R * Math.cos(angle),
            z: zc + R * Math.sin(angle)
        };
    }

    static penetrationCorrection(dx, dz, distance, overlap) {
        if (distance === 0) return { x: 0, z: 0 };
        const correctionMag = overlap / 2;
        const nx = dx / distance;
        const nz = dz / distance;
        return {
            x: nx * correctionMag,
            z: nz * correctionMag
        };
    }

    static impulse(force, dt) {
        return force * dt;
    }

    static velocityChangeFromImpulse(impulse, mass) {
        if (mass === 0) return 0;
        return impulse / mass;
    }

    static torqueFromOffCenterHit(radius, offset, impulse) {
        return offset * radius * impulse;
    }

    static angularVelocityChangeFromHit(radius, offset, impulse, momentOfInertia) {
        if (momentOfInertia === 0) return 0;
        return (offset * radius * impulse) / momentOfInertia;
    }

    static get G() { return 6.67430e-11; }
    static get g() { return 9.81; }
    static get ρ_air() { return 1.225; }
    static get R_gas() { return 287.05; }
    static get σ() { return 5.670374419e-8; }
}

export default PhysicsLaws;