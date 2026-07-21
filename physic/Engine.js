console.log("🔥 ملف Engine.js يعمل الآن بفيزياء واقعية ومطابقة تماماً للدراسة العلمية!");

import { Collision } from "./Collision.js";
import { Vector3 } from './Vector3.js';

export class Engine {
    constructor(table) {
        this.table = table;
        this.balls = [];
        this.maxDt = 1 / 60;
        this.subSteps = 8; 
    }

    addBall(ball) {
        this.balls.push(ball);
        ball.angularVelocity ??= 0;
    }

    removeBall(ball) {
        const i = this.balls.indexOf(ball);
        if (i !== -1) this.balls.splice(i, 1);
    }

    getSafeIBody(ball) {
        return ball.momentOfInertia;
    }

    getSlip(ball) {
        const v = ball.velocity.length();
        const w = Math.abs(ball.angularVelocity || 0);
        return v - w * ball.radius;
    }

   
    update(dt) {
        const stepDt = Math.min(dt, this.maxDt) / this.subSteps;

        for (let i = 0; i < this.subSteps; i++) {
            this.resolvePockets(); 

            this.applyPhysicsForces(stepDt);
            
            this.integrate(stepDt);

            this.resolveWallCollisions();
            this.resolveBallCollisionsAdvanced();

            this.sleepSystem();
        }
    }

    applyPhysicsForces(dt) {
        const g = this.table.gravity ?? 9.81;
        const muRolling = this.table.frictionCoefficient ?? 0.02; 
        const muSliding = b => b.friction_coeff ?? 0.2;          

        for (const b of this.balls) {
            const v = b.velocity.length();
            if (v < 1e-8) continue;

            const slip = this.getSlip(b);
            const isRolling = Math.abs(slip) < 0.05;
            b.rolling = isRolling; 

            if (isRolling) {
                const deceleration = muRolling * g;
                const newSpeed = Math.max(0, v - deceleration * dt);
                
                const dir = b.velocity.clone().normalize();
                b.velocity.set(dir.x * newSpeed, 0, dir.z * newSpeed);
                b.angularVelocity = newSpeed / b.radius; 
            } else {
                const F_friction = muSliding(b) * b.mass * g;
                
                const a_deceleration = F_friction / b.mass;
                const newSpeed = Math.max(0, v - a_deceleration * dt);
                const dir = b.velocity.clone().normalize();
                b.velocity.set(dir.x * newSpeed, 0, dir.z * newSpeed);

                const torque = F_friction * b.radius;
                const alpha = torque / b.momentOfInertia;
                
                b.angularVelocity += alpha * dt;
                const rollingW = newSpeed / b.radius;
                if (b.angularVelocity > rollingW) {
                    b.angularVelocity = rollingW;
                }
            }

            const rho = this.table.air_rho ?? 1.225;
            const Cd = b.drag_coeff ?? 0.01;
            const A = Math.PI * b.radius * b.radius;
            const F_drag = 0.5 * rho * Cd * A * v * v;
            const a_drag = F_drag / b.mass;
            const speedAfterDrag = Math.max(0, b.velocity.length() - a_drag * dt);
            if (speedAfterDrag > 0) {
                const dir = b.velocity.clone().normalize();
                b.velocity.set(dir.x * speedAfterDrag, 0, dir.z * speedAfterDrag);
            }
        }
    }

    integrate(dt) {
        for (const b of this.balls) {
            b.integrate(dt);
        }
    }

    resolveWallCollisions() {
        for (const b of this.balls) {
            if (this.table.resolveWallCollision) {
                this.table.resolveWallCollision(b);
            } else if (this.table.checkWallCollision) {
                this.table.checkWallCollision(b);
            }
        }
    }

    resolveBallCollisionsAdvanced() {
        const maxIterations = 8;
        for (let iter = 0; iter < maxIterations; iter++) {
            let collisionHappened = false;
            for (let i = 0; i < this.balls.length; i++) {
                for (let j = i + 1; j < this.balls.length; j++) {
                    const ballA = this.balls[i];
                    const ballB = this.balls[j];
                    
                    if (Collision.checkBallBall(ballA, ballB)) {
                        Collision.resolvePenetration(ballA, ballB);
                        Collision.resolveCollision(ballA, ballB);
                        collisionHappened = true;
                    }
                }
            }
            if (!collisionHappened) break;
        }
    }

    resolvePockets() {
        if (typeof this.table.isBallInPocket === 'function') {
            this.balls = this.balls.filter(b => {
                const pocketed = this.table.isBallInPocket(b);
                if (pocketed) {
                    b.velocity.set(0, 0, 0);
                    b.angularVelocity = 0;
                    console.log(`🕳️ الكرة ${b.id} سقطت في الجيب`);
                }
                return !pocketed;
            });
        }
    }

    sleepSystem() {
        const stopThreshold = 0.02; 

        for (const b of this.balls) {
            if (b.velocity.length() < stopThreshold) {
                b.velocity.set(0, 0, 0);
                b.angularVelocity = 0;
                b.rolling = false;
            }
        }
    }

   
    applyCueStrike(ball, cue) {
        if (!ball || !cue || cue.state !== "AIMING") return;

        const shot = cue.getShotData(ball);
        
        console.log(`🚀 تنفيذ الضربة للكرة البيضاء. الدفع الخطي: ${shot.velocityImpulse.length().toFixed(2)} م/ث، الدوران الجانبي الناتجة: ${shot.angularVelocityImpulse.toFixed(2)} راديان/ث`);

        ball.velocity.set(shot.velocityImpulse.x, 0, shot.velocityImpulse.z);

        ball.angularVelocity = shot.angularVelocityImpulse;

        ball.rolling = false;

        cue.reset();
    }

    getTotalKineticEnergy() {
        let total = 0;
        for (const ball of this.balls) {
            const speedSq = ball.velocity.lengthSquared();
            const linearKE = 0.5 * ball.mass * speedSq;
            const rotationalKE = 0.5 * ball.momentOfInertia * ball.angularVelocity * ball.angularVelocity;
            total += linearKE + rotationalKE;
        }
        return total;
    }

    getStats() {
        const momentum = this.getTotalMomentum();
        return {
            totalBalls: this.balls.length,
            totalKineticEnergy: this.getTotalKineticEnergy(),
            totalMomentum: Math.sqrt(momentum.x * momentum.x + momentum.z * momentum.z),
            activeBalls: this.balls.filter(b => b.velocity.length() > 0.01).length
        };
    }

    getTotalMomentum() {
        let totalX = 0, totalZ = 0;
        for (const ball of this.balls) {
            totalX += ball.mass * ball.velocity.x;
            totalZ += ball.mass * ball.velocity.z;
        }
        return { x: totalX, z: totalZ };
    }
}