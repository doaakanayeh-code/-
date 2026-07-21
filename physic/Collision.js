import { Vector3 } from './Vector3.js';

export class Collision {
    static checkBallBall(ballA, ballB) {
        const dx = ballB.position.x - ballA.position.x;
        const dz = ballB.position.z - ballA.position.z;
        const distanceSquared = dx * dx + dz * dz;
        const sumRadii = ballA.radius + ballB.radius;
        return distanceSquared <= (sumRadii * sumRadii);
    }

    static resolvePenetration(ballA, ballB) {
        const dx = ballB.position.x - ballA.position.x;
        const dz = ballB.position.z - ballA.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        
        if (distance === 0 || distance > (ballA.radius + ballB.radius)) return;

        const penetrationDepth = (ballA.radius + ballB.radius) - distance;
        
        const percent = 0.8;
        const slop = 0.001;
        const correctionMagnitude = (Math.max(penetrationDepth - slop, 0) / (1 / ballA.mass + 1 / ballB.mass)) * percent;

        const nx = dx / distance;
        const nz = dz / distance;

        ballA.position.x -= (1 / ballA.mass) * nx * correctionMagnitude;
        ballA.position.z -= (1 / ballA.mass) * nz * correctionMagnitude;
        ballB.position.x += (1 / ballB.mass) * nx * correctionMagnitude;
        ballB.position.z += (1 / ballB.mass) * nz * correctionMagnitude;
        
        ballA.position.y = 0;
        ballB.position.y = 0;
    }

    static resolveCollision(ballA, ballB) {
        const dx = ballB.position.x - ballA.position.x;
        const dz = ballB.position.z - ballA.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        
        if (distance === 0) return;

        const nx = dx / distance;
        const nz = dz / distance;
        
        const tx = -nz;
        const tz = nx;
        
        const v1n = ballA.velocity.x * nx + ballA.velocity.z * nz;
        const v1t = ballA.velocity.x * tx + ballA.velocity.z * tz;
        const v2n = ballB.velocity.x * nx + ballB.velocity.z * nz;
        const v2t = ballB.velocity.x * tx + ballB.velocity.z * tz;
        
        const velAlongNormal = v2n - v1n;
        
        if (velAlongNormal > 0) return;
        
        const restitution = ballA.restitution ?? 0.95;
        
        const massA = ballA.mass;
        const massB = ballB.mass;
        
        let impulseScalar = -(1 + restitution) * velAlongNormal;
        impulseScalar /= (1 / massA) + (1 / massB);
        
        const v1n_after = v1n - impulseScalar / massA;
        const v2n_after = v2n + impulseScalar / massB;
        
        ballA.velocity.x = (v1n_after * nx) + (v1t * tx);
        ballA.velocity.z = (v1n_after * nz) + (v1t * tz);
        ballB.velocity.x = (v2n_after * nx) + (v2t * tx);
        ballB.velocity.z = (v2n_after * nz) + (v2t * tz);
        
        ballA.velocity.y = 0;
        ballB.velocity.y = 0;
        
        const frictionSpinTransfer = 0.05;
        const oldSpinA = ballA.angularVelocity;
        const oldSpinB = ballB.angularVelocity;

        ballA.angularVelocity = oldSpinA * (1 - frictionSpinTransfer) + oldSpinB * frictionSpinTransfer;
        ballB.angularVelocity = oldSpinB * (1 - frictionSpinTransfer) + oldSpinA * frictionSpinTransfer;
    }

    static resolveMultipleCollisions(balls, maxIterations = 8) {
        let iteration = 0;
        let collisionHappened = true;

        while (collisionHappened && iteration < maxIterations) {
            collisionHappened = false;

            for (let i = 0; i < balls.length; i++) {
                for (let j = i + 1; j < balls.length; j++) {
                    if (this.checkBallBall(balls[i], balls[j])) {
                        this.resolvePenetration(balls[i], balls[j]);
                        this.resolveCollision(balls[i], balls[j]);
                        collisionHappened = true;
                    }
                }
            }
            iteration++;
        }
    }
}