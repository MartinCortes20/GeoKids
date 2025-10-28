/**
 * GeoKids - Utilidades Matemáticas
 * Funciones matemáticas para operaciones con vectores, matrices y transformaciones
 */

/**
 * Clase Vector3 - Representa un vector 3D
 */
class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    /**
     * Suma de vectores
     */
    add(v) {
        return new Vector3(
            this.x + v.x,
            this.y + v.y,
            this.z + v.z
        );
    }

    /**
     * Resta de vectores
     */
    subtract(v) {
        return new Vector3(
            this.x - v.x,
            this.y - v.y,
            this.z - v.z
        );
    }

    /**
     * Multiplicación por escalar
     */
    multiply(scalar) {
        return new Vector3(
            this.x * scalar,
            this.y * scalar,
            this.z * scalar
        );
    }

    /**
     * División por escalar
     */
    divide(scalar) {
        if (scalar === 0) throw new Error("División por cero");
        return new Vector3(
            this.x / scalar,
            this.y / scalar,
            this.z / scalar
        );
    }

    /**
     * Producto punto (dot product)
     */
    dot(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    /**
     * Producto cruz (cross product)
     */
    cross(v) {
        return new Vector3(
            this.y * v.z - this.z * v.y,
            this.z * v.x - this.x * v.z,
            this.x * v.y - this.y * v.x
        );
    }

    /**
     * Longitud (magnitud) del vector
     */
    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
    }

    /**
     * Longitud al cuadrado (más eficiente)
     */
    lengthSquared() {
        return this.x * this.x + this.y * this.y + this.z * this.z;
    }

    /**
     * Normalizar el vector (longitud = 1)
     */
    normalize() {
        const len = this.length();
        if (len === 0) return new Vector3(0, 0, 0);
        return this.divide(len);
    }

    /**
     * Distancia a otro vector
     */
    distanceTo(v) {
        return this.subtract(v).length();
    }

    /**
     * Interpolar linealmente entre este vector y otro
     */
    lerp(v, t) {
        return new Vector3(
            this.x + (v.x - this.x) * t,
            this.y + (v.y - this.y) * t,
            this.z + (v.z - this.z) * t
        );
    }

    /**
     * Clonar el vector
     */
    clone() {
        return new Vector3(this.x, this.y, this.z);
    }

    /**
     * Convertir a array
     */
    toArray() {
        return [this.x, this.y, this.z];
    }

    /**
     * Crear desde array
     */
    static fromArray(arr) {
        return new Vector3(arr[0], arr[1], arr[2]);
    }
}

/**
 * Clase Matrix4 - Representa una matriz 4x4 para transformaciones 3D
 */
class Matrix4 {
    constructor() {
        // Matriz identidad por defecto
        this.elements = [
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ];
    }

    /**
     * Establece la matriz como identidad
     */
    identity() {
        this.elements = [
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ];
        return this;
    }

    /**
     * Matriz de traslación
     */
    static translation(x, y, z) {
        const m = new Matrix4();
        m.elements = [
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            x, y, z, 1
        ];
        return m;
    }

    /**
     * Matriz de rotación en X
     */
    static rotationX(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const m = new Matrix4();
        m.elements = [
            1, 0,  0, 0,
            0, c,  s, 0,
            0, -s, c, 0,
            0, 0,  0, 1
        ];
        return m;
    }

    /**
     * Matriz de rotación en Y
     */
    static rotationY(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const m = new Matrix4();
        m.elements = [
            c, 0, -s, 0,
            0, 1,  0, 0,
            s, 0,  c, 0,
            0, 0,  0, 1
        ];
        return m;
    }

    /**
     * Matriz de rotación en Z
     */
    static rotationZ(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const m = new Matrix4();
        m.elements = [
            c,  s, 0, 0,
            -s, c, 0, 0,
            0,  0, 1, 0,
            0,  0, 0, 1
        ];
        return m;
    }

    /**
     * Matriz de escalamiento
     */
    static scaling(sx, sy, sz) {
        const m = new Matrix4();
        m.elements = [
            sx, 0,  0,  0,
            0,  sy, 0,  0,
            0,  0,  sz, 0,
            0,  0,  0,  1
        ];
        return m;
    }

    /**
     * Multiplicación de matrices
     */
    multiply(other) {
        const a = this.elements;
        const b = other.elements;
        const result = new Matrix4();
        const r = result.elements;

        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                r[row * 4 + col] = 
                    a[row * 4 + 0] * b[0 * 4 + col] +
                    a[row * 4 + 1] * b[1 * 4 + col] +
                    a[row * 4 + 2] * b[2 * 4 + col] +
                    a[row * 4 + 3] * b[3 * 4 + col];
            }
        }

        return result;
    }

    /**
     * Transformar un vector por esta matriz
     */
    transformVector(v) {
        const m = this.elements;
        const x = v.x, y = v.y, z = v.z;
        
        return new Vector3(
            m[0] * x + m[4] * y + m[8]  * z + m[12],
            m[1] * x + m[5] * y + m[9]  * z + m[13],
            m[2] * x + m[6] * y + m[10] * z + m[14]
        );
    }

    /**
     * Matriz de proyección en perspectiva
     */
    static perspective(fov, aspect, near, far) {
        const f = 1.0 / Math.tan(fov / 2);
        const rangeInv = 1.0 / (near - far);
        
        const m = new Matrix4();
        m.elements = [
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (near + far) * rangeInv, -1,
            0, 0, near * far * rangeInv * 2, 0
        ];
        return m;
    }

    /**
     * Matriz de proyección ortográfica
     */
    static orthographic(left, right, bottom, top, near, far) {
        const w = right - left;
        const h = top - bottom;
        const d = far - near;
        
        const m = new Matrix4();
        m.elements = [
            2/w, 0,   0,    0,
            0,   2/h, 0,    0,
            0,   0,   -2/d, 0,
            -(right+left)/w, -(top+bottom)/h, -(far+near)/d, 1
        ];
        return m;
    }

    /**
     * Clonar matriz
     */
    clone() {
        const m = new Matrix4();
        m.elements = [...this.elements];
        return m;
    }
}

/**
 * Utilidades matemáticas generales
 */
const MathUtils = {
    /**
     * Convierte grados a radianes
     */
    degToRad(degrees) {
        return degrees * (Math.PI / 180);
    },

    /**
     * Convierte radianes a grados
     */
    radToDeg(radians) {
        return radians * (180 / Math.PI);
    },

    /**
     * Clamp (limitar) un valor entre min y max
     */
    clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    },

    /**
     * Interpolación lineal
     */
    lerp(a, b, t) {
        return a + (b - a) * t;
    },

    /**
     * Mapear un valor de un rango a otro
     */
    map(value, inMin, inMax, outMin, outMax) {
        return outMin + (outMax - outMin) * ((value - inMin) / (inMax - inMin));
    },

    /**
     * Verificar si dos números son aproximadamente iguales
     */
    approximately(a, b, epsilon = 0.0001) {
        return Math.abs(a - b) < epsilon;
    },

    /**
     * Suavizado (smoothstep)
     */
    smoothstep(edge0, edge1, x) {
        const t = this.clamp((x - edge0) / (edge1 - edge0), 0, 1);
        return t * t * (3 - 2 * t);
    },

    /**
     * Calcular área de un triángulo 3D
     */
    triangleArea(p1, p2, p3) {
        const v1 = new Vector3(
            p2.x - p1.x,
            p2.y - p1.y,
            p2.z - p1.z
        );
        const v2 = new Vector3(
            p3.x - p1.x,
            p3.y - p1.y,
            p3.z - p1.z
        );
        
        const cross = v1.cross(v2);
        return cross.length() / 2;
    },

    /**
     * Calcular normal de un triángulo
     */
    triangleNormal(p1, p2, p3) {
        const v1 = new Vector3(
            p2.x - p1.x,
            p2.y - p1.y,
            p2.z - p1.z
        );
        const v2 = new Vector3(
            p3.x - p1.x,
            p3.y - p1.y,
            p3.z - p1.z
        );
        
        return v1.cross(v2).normalize();
    },

    /**
     * Distancia de un punto a un plano
     */
    pointToPlaneDistance(point, planePoint, planeNormal) {
        const v = new Vector3(
            point.x - planePoint.x,
            point.y - planePoint.y,
            point.z - planePoint.z
        );
        return v.dot(planeNormal);
    },

    /**
     * Generar número aleatorio en rango
     */
    random(min = 0, max = 1) {
        return min + Math.random() * (max - min);
    },

    /**
     * Generar entero aleatorio en rango
     */
    randomInt(min, max) {
        return Math.floor(this.random(min, max + 1));
    }
};

/**
 * Curvas paramétricas
 */
const Curves = {
    /**
     * Curva de Bézier cúbica
     */
    bezier(t, p0, p1, p2, p3) {
        const t2 = t * t;
        const t3 = t2 * t;
        const mt = 1 - t;
        const mt2 = mt * mt;
        const mt3 = mt2 * mt;

        return new Vector3(
            mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
            mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y,
            mt3 * p0.z + 3 * mt2 * t * p1.z + 3 * mt * t2 * p2.z + t3 * p3.z
        );
    },

    /**
     * Curva de Hermite
     */
    hermite(t, p0, p1, m0, m1) {
        const t2 = t * t;
        const t3 = t2 * t;

        const h00 = 2 * t3 - 3 * t2 + 1;
        const h10 = t3 - 2 * t2 + t;
        const h01 = -2 * t3 + 3 * t2;
        const h11 = t3 - t2;

        return new Vector3(
            h00 * p0.x + h10 * m0.x + h01 * p1.x + h11 * m1.x,
            h00 * p0.y + h10 * m0.y + h01 * p1.y + h11 * m1.y,
            h00 * p0.z + h10 * m0.z + h01 * p1.z + h11 * m1.z
        );
    },

    /**
     * Catmull-Rom spline
     */
    catmullRom(t, p0, p1, p2, p3) {
        const t2 = t * t;
        const t3 = t2 * t;

        return new Vector3(
            0.5 * ((2 * p1.x) + 
                   (-p0.x + p2.x) * t + 
                   (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + 
                   (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
            0.5 * ((2 * p1.y) + 
                   (-p0.y + p2.y) * t + 
                   (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + 
                   (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
            0.5 * ((2 * p1.z) + 
                   (-p0.z + p2.z) * t + 
                   (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + 
                   (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3)
        );
    }
};

// Exportar
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        Vector3,
        Matrix4,
        MathUtils,
        Curves
    };
}