/**
 * GeoKids - Sistema de Mallas 3D
 * Clase Vertex: Representa un vértice en el espacio 3D
 */
class Vertex {
    constructor(x, y, z) {
        this.position = [x, y, z];
        this.normal = [0, 0, 0];
        this.color = [1, 1, 1, 1]; // RGBA (blanco por defecto)
    }

    /**
     * Clona el vértice
     */
    clone() {
        const v = new Vertex(this.position[0], this.position[1], this.position[2]);
        v.normal = [...this.normal];
        v.color = [...this.color];
        return v;
    }
}

/**
 * Clase Face: Representa una cara triangular
 */
class Face {
    constructor(v1, v2, v3) {
        this.vertices = [v1, v2, v3]; // Índices de vértices
        this.normal = [0, 0, 0];
    }

    /**
     * Calcula la normal de la cara usando producto cruz
     * @param {Array<Vertex>} vertexArray - Array de vértices de la malla
     */
    calculateNormal(vertexArray) {
        const p1 = vertexArray[this.vertices[0]].position;
        const p2 = vertexArray[this.vertices[1]].position;
        const p3 = vertexArray[this.vertices[2]].position;
        
        // Vectores del triángulo
        const v1 = [p2[0]-p1[0], p2[1]-p1[1], p2[2]-p1[2]];
        const v2 = [p3[0]-p1[0], p3[1]-p1[1], p3[2]-p1[2]];
        
        // Producto cruz: v1 × v2
        this.normal = [
            v1[1]*v2[2] - v1[2]*v2[1],
            v1[2]*v2[0] - v1[0]*v2[2],
            v1[0]*v2[1] - v1[1]*v2[0]
        ];
        
        // Normalizar (longitud = 1)
        const length = Math.sqrt(
            this.normal[0]**2 + this.normal[1]**2 + this.normal[2]**2
        );
        
        if (length > 0.0001) {
            this.normal = this.normal.map(n => n / length);
        }
    }

    /**
     * Verifica si la cara es degenerada (área muy pequeña)
     */
    isDegenerate(vertexArray, epsilon = 0.0001) {
        const p1 = vertexArray[this.vertices[0]].position;
        const p2 = vertexArray[this.vertices[1]].position;
        const p3 = vertexArray[this.vertices[2]].position;
        
        const v1 = [p2[0]-p1[0], p2[1]-p1[1], p2[2]-p1[2]];
        const v2 = [p3[0]-p1[0], p3[1]-p1[1], p3[2]-p1[2]];
        
        const cross = [
            v1[1]*v2[2] - v1[2]*v2[1],
            v1[2]*v2[0] - v1[0]*v2[2],
            v1[0]*v2[1] - v1[1]*v2[0]
        ];
        
        const area = Math.sqrt(cross[0]**2 + cross[1]**2 + cross[2]**2) / 2;
        return area < epsilon;
    }
}

/**
 * Clase Mesh: Representa una malla 3D completa
 */
class Mesh {
    constructor(name = "Mesh") {
        this.name = name;
        this.vertices = [];  // Array de objetos Vertex
        this.faces = [];     // Array de objetos Face
        this.transform = {
            position: [0, 0, 0],
            rotation: [0, 0, 0], // Euler angles en radianes
            scale: [1, 1, 1]
        };
    }

    /**
     * Agrega un vértice a la malla
     * @returns {number} Índice del vértice agregado
     */
    addVertex(x, y, z) {
        this.vertices.push(new Vertex(x, y, z));
        return this.vertices.length - 1;
    }

    /**
     * Agrega una cara triangular
     * @param {number} v1 - Índice del primer vértice
     * @param {number} v2 - Índice del segundo vértice
     * @param {number} v3 - Índice del tercer vértice
     */
    addFace(v1, v2, v3) {
        if (v1 >= 0 && v1 < this.vertices.length &&
            v2 >= 0 && v2 < this.vertices.length &&
            v3 >= 0 && v3 < this.vertices.length) {
            this.faces.push(new Face(v1, v2, v3));
        } else {
            console.error(`Índices de vértice inválidos: ${v1}, ${v2}, ${v3}`);
        }
    }

    /**
     * Calcula todas las normales de las caras
     */
    calculateAllNormals() {
        this.faces.forEach(face => face.calculateNormal(this.vertices));
    }

    /**
     * Calcula normales suavizadas por vértice (promedio de normales de caras adyacentes)
     */
    calculateSmoothNormals() {
        // Reiniciar normales de vértices
        this.vertices.forEach(v => v.normal = [0, 0, 0]);

        // Acumular normales de caras en vértices
        this.faces.forEach(face => {
            face.vertices.forEach(vIndex => {
                const vertex = this.vertices[vIndex];
                vertex.normal[0] += face.normal[0];
                vertex.normal[1] += face.normal[1];
                vertex.normal[2] += face.normal[2];
            });
        });

        // Normalizar
        this.vertices.forEach(vertex => {
            const length = Math.sqrt(
                vertex.normal[0]**2 + vertex.normal[1]**2 + vertex.normal[2]**2
            );
            if (length > 0.0001) {
                vertex.normal = vertex.normal.map(n => n / length);
            }
        });
    }

    /**
     * Convierte la malla a formato de buffers para WebGL/Canvas
     * @returns {Object} Objeto con arrays de datos
     */
    toBufferData() {
        const vertexData = [];
        const normalData = [];
        const colorData = [];
        const indices = [];

        this.faces.forEach((face, faceIndex) => {
            face.vertices.forEach((vIndex, i) => {
                const v = this.vertices[vIndex];
                
                // Agregar posición
                vertexData.push(...v.position);
                
                // Agregar normal (de la cara)
                normalData.push(...face.normal);
                
                // Agregar color
                colorData.push(...v.color);
                
                // Agregar índice
                indices.push(faceIndex * 3 + i);
            });
        });

        return { 
            vertexData, 
            normalData, 
            colorData, 
            indices,
            vertexCount: vertexData.length / 3 
        };
    }

    /**
     * Obtiene información estadística de la malla
     */
    getStats() {
        return {
            name: this.name,
            vertices: this.vertices.length,
            faces: this.faces.length,
            triangles: this.faces.length,
            edges: this.faces.length * 3 / 2 // Aproximación para malla cerrada
        };
    }

    /**
     * Aplica un color uniforme a todos los vértices
     */
    setColor(r, g, b, a = 1) {
        this.vertices.forEach(v => {
            v.color = [r, g, b, a];
        });
    }

    /**
     * Clona la malla
     */
    clone() {
        const newMesh = new Mesh(this.name + "_clone");
        newMesh.vertices = this.vertices.map(v => v.clone());
        newMesh.faces = this.faces.map(f => new Face(...f.vertices));
        newMesh.transform = {
            position: [...this.transform.position],
            rotation: [...this.transform.rotation],
            scale: [...this.transform.scale]
        };
        return newMesh;
    }

    /**
     * Centra la malla en el origen
     */
    center() {
        if (this.vertices.length === 0) return;

        // Calcular centro
        const center = [0, 0, 0];
        this.vertices.forEach(v => {
            center[0] += v.position[0];
            center[1] += v.position[1];
            center[2] += v.position[2];
        });
        center[0] /= this.vertices.length;
        center[1] /= this.vertices.length;
        center[2] /= this.vertices.length;

        // Trasladar vértices
        this.vertices.forEach(v => {
            v.position[0] -= center[0];
            v.position[1] -= center[1];
            v.position[2] -= center[2];
        });
    }
}

// Exportar para uso en Node.js o navegador
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Vertex, Face, Mesh };
}