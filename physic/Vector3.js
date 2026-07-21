export class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    static create(x = 0, y = 0, z = 0) {
        return new Vector3(x, y, z);
    }

    static fromPoints(a, b) {
        return new Vector3(
            b.x - a.x,
            b.y - a.y,
            b.z - a.z
        );
    }

    clone() {
        return new Vector3(this.x, this.y, this.z);
    }

    copyFrom(v) {
        this.x = v.x;
        this.y = v.y;
        this.z = v.z;
        return this;
    }

    set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
        return this;
    }

    lengthSquared() {
        return (
            this.x * this.x +
            this.y * this.y +
            this.z * this.z
        );
    }

    length() {
        return Math.sqrt(this.lengthSquared());
    }

    distanceSquaredTo(v) {
        const dx = this.x - v.x;
        const dy = this.y - v.y;
        const dz = this.z - v.z;

        return (
            dx * dx +
            dy * dy +
            dz * dz
        );
    }

    distanceTo(v) {
        return Math.sqrt(this.distanceSquaredTo(v));
    }

    normalize() {
        const len = this.length();

        if (len < 1e-10) {
            this.set(0, 0, 0);
            return this;
        }

        this.x /= len;
        this.y /= len;
        this.z /= len;

        return this;
    }

    getNormalized() {
        return this.clone().normalize();
    }

    setLength(newLength) {
        const len = this.length();

        if (len < 1e-10) {
            return this;
        }

        return this.multiplyBy(newLength / len);
    }

    add(v) {
        return new Vector3(
            this.x + v.x,
            this.y + v.y,
            this.z + v.z
        );
    }

    subtract(v) {
        return new Vector3(
            this.x - v.x,
            this.y - v.y,
            this.z - v.z
        );
    }

    multiplyScalar(s) {
        return new Vector3(
            this.x * s,
            this.y * s,
            this.z * s
        );
    }

    divideScalar(s) {
        if (s === 0) {
            throw new Error("Division by zero");
        }

        return new Vector3(
            this.x / s,
            this.y / s,
            this.z / s
        );
    }

    addTo(v, scale = 1) {
        this.x += v.x * scale;
        this.y += v.y * scale;
        this.z += v.z * scale;
        return this;
    }

    subtractFrom(v) {
        this.x -= v.x;
        this.y -= v.y;
        this.z -= v.z;
        return this;
    }

    multiplyBy(s) {
        this.x *= s;
        this.y *= s;
        this.z *= s;
        return this;
    }

    divideBy(s) {
        if (s === 0) {
            throw new Error("Division by zero");
        }

        this.x /= s;
        this.y /= s;
        this.z /= s;
        return this;
    }

    dot(v) {
        return (
            this.x * v.x +
            this.y * v.y +
            this.z * v.z
        );
    }

    cross(v) {
        return new Vector3(
            this.y * v.z - this.z * v.y,
            this.z * v.x - this.x * v.z,
            this.x * v.y - this.y * v.x
        );
    }

    projectOnto(v) {
        const lenSq = v.lengthSquared();

        if (lenSq === 0) {
            return new Vector3();
        }

        const scalar = this.dot(v) / lenSq;

        return v.multiplyScalar(scalar);
    }

    rejectFrom(v) {
        return this.subtract(
            this.projectOnto(v)
        );
    }

    getAngleXY() {
        return Math.atan2(this.y, this.x);
    }

    getAngleXZ() {
        return Math.atan2(this.z, this.x);
    }

    setAngleXY(angle) {
        const r = Math.sqrt(this.x * this.x + this.y * this.y); 
        if (r === 0) return this; 
        
        this.x = Math.cos(angle) * r;
        this.y = Math.sin(angle) * r;

        return this;
    }

    setAngleXZ(angle) {
        const r = Math.sqrt(this.x * this.x + this.z * this.z); 
        if (r === 0) return this;
        
        this.x = Math.cos(angle) * r;
        this.z = Math.sin(angle) * r;

        return this;
    }

    initFromLengthAndAngles(length, angleXZ, angleElevation = 0) {
        this.x = length * Math.cos(angleElevation) * Math.cos(angleXZ);
        this.z = length * Math.cos(angleElevation) * Math.sin(angleXZ);
        this.y = length * Math.sin(angleElevation);

        return this;
    }

    equals(v, epsilon = 1e-6) {
        return (
            Math.abs(this.x - v.x) < epsilon &&
            Math.abs(this.y - v.y) < epsilon &&
            Math.abs(this.z - v.z) < epsilon
        );
    }

    isZero(epsilon = 1e-6) {
        return this.lengthSquared() < epsilon * epsilon;
    }

    toString() {
        return `Vector3(${this.x}, ${this.y}, ${this.z})`;
    }
}