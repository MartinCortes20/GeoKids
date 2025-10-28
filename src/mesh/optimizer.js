/**
 * GeoKids - Optimizador de Mallas
 * Funciones para optimizar y simplificar mallas
 */

/**
 * Clase para gestionar niveles de detalle (LOD)
 */
class LODMesh {
    constructor() {
        this.levels = []; // Array de { mesh, distance, name }
        this.currentLevel = 0;
    }

    /**
     * Agrega un nivel de detalle
     * @param {Mesh} mesh - Malla para este nivel
     * @param {number} distance - Distancia mínima de la cámara para usar este nivel
     * @param {string} name - Nombre descriptivo del nivel
     */
    addLevel(mesh, distance, name = '') {
        this.levels.push({ mesh, distance, name });
        // Ordenar por distancia (más cercano primero)
        this.levels.sort((a, b) => a.distance - b.distance);
    }

    /**
     * Selecciona el nivel apropiado según la distancia
     * @param {number} distanceToCamera - Distancia actual de la cámara
     * @returns {Mesh} Malla del nivel apropiado
     */
    selectLevel(distanceToCamera) {
        for (let i = this.levels.length - 1; i >= 0; i--) {
            if (distanceToCamera >= this.levels[i].distance) {
                this.currentLevel = i;
                return this.levels[i].mesh;
            }
        }
        
        // Si está más cerca que el nivel más cercano, usar el de mayor calidad
        this.currentLevel = 0;
        return this.levels[0].mesh;
    }

    /**
     * Obtiene información sobre los niveles
     */
    getLevelInfo() {
        return this.levels.map((level, index) => ({
            index,
            name: level.name || `Level ${index}`,
            distance: level.distance,
            vertices: level.mesh.vertices.length,
            faces: level.mesh.faces.length,
            isCurrent: index === this.currentLevel
        }));
    }
}

/**
 * Elimina vértices duplicados de una malla
 * @param {Mesh} mesh - Malla a optimizar
 * @param {number} epsilon - Tolerancia para considerar vértices iguales
 * @returns {Object} Información sobre la optimización
 */
function removeDuplicateVertices(mesh, epsilon = 0.0001) {
    const uniqueVertices = [];
    const indexMap = new Map(); // Mapea índice antiguo -> índice nuevo
    
    // Encontrar vértices únicos
    mesh.vertices.forEach((vertex, oldIndex) => {
        let foundIndex = -1;
        
        // Buscar si ya existe un vértice similar
        for (let i = 0; i < uniqueVertices.length; i++) {
            const existingVertex = uniqueVertices[i];
            if (verticesEqual(vertex, existingVertex, epsilon)) {
                foundIndex = i;
                break;
            }
        }
        
        if (foundIndex === -1) {
            // Vértice único, agregarlo
            foundIndex = uniqueVertices.length;
            uniqueVertices.push(vertex);
        }
        
        indexMap.set(oldIndex, foundIndex);
    });
    
    // Actualizar caras con nuevos índices
    mesh.faces.forEach(face => {
        face.vertices = face.vertices.map(oldIdx => indexMap.get(oldIdx));
    });
    
    const originalCount = mesh.vertices.length;
    mesh.vertices = uniqueVertices;
    
    // Recalcular normales
    mesh.calculateAllNormals();
    
    return {
        originalCount,
        optimizedCount: uniqueVertices.length,
        removed: originalCount - uniqueVertices.length,
        reductionPercent: ((1 - uniqueVertices.length / originalCount) * 100).toFixed(2)
    };
}

/**
 * Verifica si dos vértices son iguales dentro de una tolerancia
 */
function verticesEqual(v1, v2, epsilon) {
    return Math.abs(v1.position[0] - v2.position[0]) < epsilon &&
           Math.abs(v1.position[1] - v2.position[1]) < epsilon &&
           Math.abs(v1.position[2] - v2.position[2]) < epsilon;
}

/**
 * Elimina caras degeneradas (área muy pequeña)
 * @param {Mesh} mesh - Malla a limpiar
 * @param {number} epsilon - Área mínima
 * @returns {number} Número de caras eliminadas
 */
function removeDegenerateFaces(mesh, epsilon = 0.0001) {
    const validFaces = [];
    let removed = 0;
    
    mesh.faces.forEach(face => {
        if (!face.isDegenerate(mesh.vertices, epsilon)) {
            validFaces.push(face);
        } else {
            removed++;
        }
    });
    
    mesh.faces = validFaces;
    return removed;
}

/**
 * Invierte la orientación de todas las caras
 * @param {Mesh} mesh - Malla a invertir
 */
function flipFaceOrientation(mesh) {
    mesh.faces.forEach(face => {
        // Intercambiar vértices 1 y 2 para invertir el orden
        const temp = face.vertices[1];
        face.vertices[1] = face.vertices[2];
        face.vertices[2] = temp;
    });
    
    // Recalcular normales
    mesh.calculateAllNormals();
}

/**
 * Centra la malla en el origen y opcionalmente normaliza su tamaño
 * @param {Mesh} mesh - Malla a centrar
 * @param {boolean} normalize - Si se debe normalizar el tamaño
 * @param {number} targetSize - Tamaño objetivo si se normaliza
 */
function centerAndNormalize(mesh, normalize = false, targetSize = 1.0) {
    if (mesh.vertices.length === 0) return;

    // Calcular centro (centroide)
    const center = [0, 0, 0];
    mesh.vertices.forEach(v => {
        center[0] += v.position[0];
        center[1] += v.position[1];
        center[2] += v.position[2];
    });
    center[0] /= mesh.vertices.length;
    center[1] /= mesh.vertices.length;
    center[2] /= mesh.vertices.length;

    // Trasladar al origen
    mesh.vertices.forEach(v => {
        v.position[0] -= center[0];
        v.position[1] -= center[1];
        v.position[2] -= center[2];
    });

    // Normalizar tamaño si se solicita
    if (normalize) {
        // Encontrar el vértice más lejano del origen
        let maxDist = 0;
        mesh.vertices.forEach(v => {
            const dist = Math.sqrt(
                v.position[0]**2 + v.position[1]**2 + v.position[2]**2
            );
            maxDist = Math.max(maxDist, dist);
        });

        // Escalar para que el vértice más lejano esté a targetSize
        if (maxDist > 0.0001) {
            const scale = targetSize / maxDist;
            mesh.vertices.forEach(v => {
                v.position[0] *= scale;
                v.position[1] *= scale;
                v.position[2] *= scale;
            });
        }
    }
}

/**
 * Subdivide todas las caras de la malla (subdivisión simple)
 * @param {Mesh} mesh - Malla a subdividir
 * @returns {Mesh} Nueva malla subdividida
 */
function subdivide(mesh) {
    const newMesh = new Mesh(mesh.name + "_subdivided");
    
    // Copiar vértices existentes
    mesh.vertices.forEach(v => {
        const newV = newMesh.addVertex(v.position[0], v.position[1], v.position[2]);
        newMesh.vertices[newV].color = [...v.color];
    });
    
    // Mapa de aristas -> índice del vértice medio
    const edgeMidpoints = new Map();
    
    function getEdgeMidpoint(v1, v2) {
        const key = v1 < v2 ? `${v1}-${v2}` : `${v2}-${v1}`;
        
        if (!edgeMidpoints.has(key)) {
            const p1 = mesh.vertices[v1].position;
            const p2 = mesh.vertices[v2].position;
            
            const midpoint = [
                (p1[0] + p2[0]) / 2,
                (p1[1] + p2[1]) / 2,
                (p1[2] + p2[2]) / 2
            ];
            
            const newIndex = newMesh.addVertex(midpoint[0], midpoint[1], midpoint[2]);
            edgeMidpoints.set(key, newIndex);
        }
        
        return edgeMidpoints.get(key);
    }
    
    // Subdividir cada cara en 4 triángulos
    mesh.faces.forEach(face => {
        const v0 = face.vertices[0];
        const v1 = face.vertices[1];
        const v2 = face.vertices[2];
        
        // Obtener puntos medios de las aristas
        const m01 = getEdgeMidpoint(v0, v1);
        const m12 = getEdgeMidpoint(v1, v2);
        const m20 = getEdgeMidpoint(v2, v0);
        
        // Crear 4 nuevas caras
        newMesh.addFace(v0, m01, m20);
        newMesh.addFace(v1, m12, m01);
        newMesh.addFace(v2, m20, m12);
        newMesh.addFace(m01, m12, m20);
    });
    
    newMesh.calculateAllNormals();
    return newMesh;
}

/**
 * Crea múltiples niveles LOD mediante subdivisión
 * @param {Mesh} baseMesh - Malla base
 * @param {number} levels - Número de niveles LOD
 * @returns {LODMesh} Objeto LOD con múltiples niveles
 */
function createLODLevels(baseMesh, levels = 3) {
    const lod = new LODMesh();
    
    let currentMesh = baseMesh;
    const distances = [0, 5, 15, 30, 50]; // Distancias para cada nivel
    
    for (let i = 0; i < levels; i++) {
        lod.addLevel(
            currentMesh.clone(),
            distances[i] || i * 10,
            `LOD ${i} (${currentMesh.vertices.length} verts)`
        );
        
        // Crear siguiente nivel con más detalle
        if (i < levels - 1) {
            currentMesh = subdivide(currentMesh);
        }
    }
    
    return lod;
}

/**
 * Calcula métricas de calidad de una malla
 * @param {Mesh} mesh - Malla a analizar
 * @returns {Object} Métricas de calidad
 */
function calculateMeshQuality(mesh) {
    let minArea = Infinity;
    let maxArea = 0;
    let totalArea = 0;
    let minAngle = Infinity;
    let maxAngle = 0;
    
    mesh.faces.forEach(face => {
        const p1 = mesh.vertices[face.vertices[0]].position;
        const p2 = mesh.vertices[face.vertices[1]].position;
        const p3 = mesh.vertices[face.vertices[2]].position;
        
        // Calcular área
        const v1 = [p2[0]-p1[0], p2[1]-p1[1], p2[2]-p1[2]];
        const v2 = [p3[0]-p1[0], p3[1]-p1[1], p3[2]-p1[2]];
        
        const cross = [
            v1[1]*v2[2] - v1[2]*v2[1],
            v1[2]*v2[0] - v1[0]*v2[2],
            v1[0]*v2[1] - v1[1]*v2[0]
        ];
        
        const area = Math.sqrt(cross[0]**2 + cross[1]**2 + cross[2]**2) / 2;
        minArea = Math.min(minArea, area);
        maxArea = Math.max(maxArea, area);
        totalArea += area;
        
        // Calcular ángulos del triángulo
        const angles = calculateTriangleAngles(p1, p2, p3);
        minAngle = Math.min(minAngle, ...angles);
        maxAngle = Math.max(maxAngle, ...angles);
    });
    
    const avgArea = totalArea / mesh.faces.length;
    
    return {
        surfaceArea: totalArea,
        avgFaceArea: avgArea,
        minFaceArea: minArea,
        maxFaceArea: maxArea,
        areaStdDev: calculateAreaStdDev(mesh, avgArea),
        minAngle: minAngle * (180 / Math.PI), // Convertir a grados
        maxAngle: maxAngle * (180 / Math.PI),
        quality: calculateOverallQuality(minAngle, maxAngle, minArea, maxArea)
    };
}

/**
 * Calcula los ángulos de un triángulo
 */
function calculateTriangleAngles(p1, p2, p3) {
    function vectorLength(v) {
        return Math.sqrt(v[0]**2 + v[1]**2 + v[2]**2);
    }
    
    function dotProduct(v1, v2) {
        return v1[0]*v2[0] + v1[1]*v2[1] + v1[2]*v2[2];
    }
    
    const v1 = [p2[0]-p1[0], p2[1]-p1[1], p2[2]-p1[2]];
    const v2 = [p3[0]-p1[0], p3[1]-p1[1], p3[2]-p1[2]];
    const v3 = [p3[0]-p2[0], p3[1]-p2[1], p3[2]-p2[2]];
    
    const len1 = vectorLength(v1);
    const len2 = vectorLength(v2);
    const len3 = vectorLength(v3);
    
    const angle1 = Math.acos(Math.max(-1, Math.min(1, dotProduct(v1, v2) / (len1 * len2))));
    const angle2 = Math.acos(Math.max(-1, Math.min(1, -dotProduct(v1, v3) / (len1 * len3))));
    const angle3 = Math.PI - angle1 - angle2;
    
    return [angle1, angle2, angle3];
}

/**
 * Calcula la desviación estándar del área de las caras
 */
function calculateAreaStdDev(mesh, avgArea) {
    let sumSquaredDiff = 0;
    
    mesh.faces.forEach(face => {
        const p1 = mesh.vertices[face.vertices[0]].position;
        const p2 = mesh.vertices[face.vertices[1]].position;
        const p3 = mesh.vertices[face.vertices[2]].position;
        
        const v1 = [p2[0]-p1[0], p2[1]-p1[1], p2[2]-p1[2]];
        const v2 = [p3[0]-p1[0], p3[1]-p1[1], p3[2]-p1[2]];
        
        const cross = [
            v1[1]*v2[2] - v1[2]*v2[1],
            v1[2]*v2[0] - v1[0]*v2[2],
            v1[0]*v2[1] - v1[1]*v2[0]
        ];
        
        const area = Math.sqrt(cross[0]**2 + cross[1]**2 + cross[2]**2) / 2;
        const diff = area - avgArea;
        sumSquaredDiff += diff * diff;
    });
    
    return Math.sqrt(sumSquaredDiff / mesh.faces.length);
}

/**
 * Calcula un puntaje general de calidad (0-100)
 */
function calculateOverallQuality(minAngle, maxAngle, minArea, maxArea) {
    // Penalizar ángulos muy pequeños o muy grandes
    const angleQuality = Math.max(0, 100 - Math.abs(60 - (minAngle * 180 / Math.PI)));
    
    // Penalizar variación extrema en áreas
    const areaRatio = minArea / (maxArea || 1);
    const areaQuality = areaRatio * 100;
    
    return (angleQuality + areaQuality) / 2;
}

// Exportar
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        LODMesh,
        removeDuplicateVertices,
        removeDegenerateFaces,
        flipFaceOrientation,
        centerAndNormalize,
        subdivide,
        createLODLevels,
        calculateMeshQuality
    };
}