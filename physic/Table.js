import { Vector3 } from './Vector3.js';
import { PhysicsLaws } from './PhysicsLaws.js';

export default class PhysicsTable {
  constructor(width = 3.2, length = 1.6) {
    const scaleFactor = 100;
    this.width = width * scaleFactor;
    this.length = length * scaleFactor;

    this.minX = -this.width / 2;
    this.maxX = this.width / 2;
    this.minZ = -this.length / 2;
    this.maxZ = this.length / 2;

    this.gravity = PhysicsLaws.g * scaleFactor;
    this.air_rho = PhysicsLaws.ρ_air;
    this.frictionCoefficient = 0.04;
    
    this.radius = 11.5;
    this.updatePockets();
  }

  setDimensions(width, length) {
    const scaleFactor = 100;
    this.width = width * scaleFactor;
    this.length = length * scaleFactor;
    this.minX = -this.width / 2;
    this.maxX = this.width / 2;
    this.minZ = -this.length / 2;
    this.maxZ = this.length / 2;
    this.updatePockets();
  }

  updatePockets() {
    const midX = (this.minX + this.maxX) / 2;
    const pRadius = this.radius * 1.8;

    this.pockets = [
      { x: this.minX, z: this.minZ, radius: pRadius },
      { x: midX,      z: this.minZ, radius: pRadius },
      { x: this.maxX, z: this.minZ, radius: pRadius },
      { x: this.minX, z: this.maxZ, radius: pRadius },
      { x: midX,      z: this.maxZ, radius: pRadius },
      { x: this.maxX, z: this.maxZ, radius: pRadius }
    ];
  }

  checkWallCollision(ball) {
    let collision = false;
    
    if (!this.radiusSet && ball.radius) {
      this.radius = ball.radius;
      this.updatePockets();
      this.radiusSet = true;
    }

    const restitution = 0.65;
    const cushionFriction = 0.98;

    if (this.isBallInPocket(ball)) {
      return false;
    }

    if (ball.position.x + ball.radius > this.maxX) {
      ball.position.x = this.maxX - ball.radius;
      ball.velocity.x = PhysicsLaws.reflectX(ball.velocity.x, restitution);
      ball.velocity.z *= cushionFriction;
      collision = true;
    } else if (ball.position.x - ball.radius < this.minX) {
      ball.position.x = this.minX + ball.radius;
      ball.velocity.x = PhysicsLaws.reflectX(ball.velocity.x, restitution);
      ball.velocity.z *= cushionFriction;
      collision = true;
    }

    if (ball.position.z + ball.radius > this.maxZ) {
      ball.position.z = this.maxZ - ball.radius;
      ball.velocity.z = PhysicsLaws.reflectZ(ball.velocity.z, restitution);
      ball.velocity.x *= cushionFriction;
      collision = true;
    } else if (ball.position.z - ball.radius < this.minZ) {
      ball.position.z = this.minZ + ball.radius;
      ball.velocity.z = PhysicsLaws.reflectZ(ball.velocity.z, restitution);
      ball.velocity.x *= cushionFriction;
      collision = true;
    }
    
    if (ball.position.y !== 0) {
      ball.position.y = 0;
      ball.velocity.y = 0;
    }
    
    return collision;
  }
  
  isBallInPocket(ball) {
    for (const pocket of this.pockets) {
      const dist = PhysicsLaws.distance(ball.position.x, ball.position.z, pocket.x, pocket.z);
      
      if (dist < pocket.radius * 0.85) {
        return true;
      }
    }
    return false;
  }
    
  resolveWallCollision(ball) {
    return this.checkWallCollision(ball);
  }
}