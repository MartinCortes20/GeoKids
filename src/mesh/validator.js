/**
 * GeoKids - Validador de Mallas
 * Funciones para verificar la integridad y calidad de las mallas
 */

/**
 * Valida una malla completa
 * @param {Mesh} mesh - Malla a validar
 * @returns {Object} Resultado de validación con issues encontrados
 */
function validateMesh(mesh) {
    const issues = [];
    
    // 1. Verificar que la malla tenga vértices y caras
    if (mesh.vertices.length === 0) {
        issues.push({
            type: 'ERROR',
            message: 'La malla no tiene vértices'
        });
        return { valid: false, issues };
    }
    
    if (mesh.faces.length === 0) {
        issues.push({
            type: 'ERROR',
            message: 'La malla no tiene caras'
        });
        return { valid: false, issues };
    }
    
    // 2. Verificar vértices duplicados
    const duplicates = findDuplicateVertices(mesh);
    if (duplicates.length > 0) {
        issues.push({
            type: 'WARNING',
            message: `Se encontraron ${duplicates.length} pares de vértices duplicados`,
            data: duplicates
        });
    }
    
    // 3. Verificar índices válidos en caras
    mesh.faces.forEach((face, faceIndex) => {
        face.vertices.forEach((vIndex, i) => {
            if (vIndex < 0 || vIndex >= mesh.vertices.length) {
                issues.push({
                    type: 'ERROR',
                    message: `Cara ${faceIndex} referencia vértice inválido: ${vIndex}`,
                    faceIndex,
                    vertexIndex: i
                });
            }
        });
    });
    
    // 4. Verificar triángulos degenerados
    const degenerateFaces = [];
    mesh.faces.forEach((face, faceIndex) => {
        if (face.isDegenerate(mesh.vertices)) {
            degenerateFaces.push(faceIndex);
        }
    });
    
    if (degenerateFaces.length > 0) {
        issues.push({
            type: 'WARNING',
            message: `Se encontraron ${degenerateFaces.length} triángulos degenerados`,
            data: degenerateFaces
        });
    }
    
    // 5. Verificar normales normalizadas
    const unnormalizedNormals = [];
    mesh.faces.forEach((face, faceIndex) => {
        const length = Math.sqrt(
            face.normal[0]**2 + face.normal[1]**2 + face.normal[2]**2
        );
        if (Math.abs(length - 1.0) > 0.001 && length > 0.001) {
            unnormalizedNormals.push({
                faceIndex,
                length
            });
        }
    });
    
    if (unnormalizedNormals.length > 0) {
        issues.push({
            type: 'WARNING',
            message: `${unnormalizedNormals.length} normales no están normalizadas`,
            data: unnormalizedNormals
        });
    }
    
    // 6. Verificar orientación consistente
    const orientationIssues = checkOrientation(mesh);
    if (orientationIssues.length > 0) {
        issues.push({
            type: 'WARNING',
            message: 'Posible orientación inconsistente de caras',
            data: orientationIssues
        });
    }
    
    // 7. Verificar malla cerrada (watertight)
    const edgeIssues = checkWatertight(mesh);
    if (edgeIssues.openEdges > 0) {
        issues.push({
            type: 'INFO',
            message: `La malla no es cerrada (${edgeIssues.openEdges} aristas abiertas)`,
            data: edgeIssues
        });
    }
    
    const hasErrors = issues.some(issue => issue.type === 'ERROR');
    
    return {
        valid: !hasErrors,
        issues,
        stats: mesh.getStats()
    };
}

/**
 * Encuentra vértices duplicados
 * @param {Mesh} mesh - Malla a analizar
 * @param {number} epsilon - Tolerancia para considerar duplicados
 * @returns {Array} Array de pares de índices duplicados
 */
function findDuplicateVertices(mesh, epsilon = 0.0001) {
    const duplicates = [];
    
    for (let i = 0; i < mesh.vertices.length; i++) {
        for (let j = i + 1; j < mesh.vertices.length; j++) {
            if (verticesEqual(mesh.vertices[i], mesh.vertices[j], epsilon)) {
                duplicates.push([i, j]);
            }
        }
    }
    
    return duplicates;
}

/**
 * Compara dos vértices
 * @param {Vertex} v1 - Primer vértice
 * @param {Vertex} v2 - Segundo vértice
 * @param {number} epsilon - Tolerancia
 * @returns {boolean} True si son iguales dentro de la tolerancia
 */
function verticesEqual(v1, v2, epsilon = 0.0001) {
    return Math.abs(v1.position[0] - v2.position[0]) < epsilon &&
           Math.abs(v1.position[1] - v2.position[1]) < epsilon &&
           Math.abs(v1.position[2] - v2.position[2]) < epsilon;
}

/**
 * Verifica la orientación consistente de las caras
 * @param {Mesh} mesh - Malla a verificar
 * @returns {Array} Array de índices de caras con posibles problemas
 */
function checkOrientation(mesh) {
    const issues = [];
    
    // Construir tabla de aristas
    const edges = new Map();
    
    mesh.faces.forEach((face, faceIndex) => {
        for (let i = 0; i < 3; i++) {
            const v1 = face.vertices[i];
            const v2 = face.vertices[(i + 1) % 3];
            
            const edgeKey = makeEdgeKey(v1, v2);
            
            if (!edges.has(edgeKey)) {
                edges.set(edgeKey, []);
            }
            edges.get(edgeKey).push({
                faceIndex,
                direction: v1 < v2 ? 1 : -1
            });
        }
    });
    
    // Verificar aristas compartidas
    edges.forEach((faceList, edgeKey) => {
        if (faceList.length === 2) {
            // Arista compartida por 2 caras
            if (faceList[0].direction === faceList[1].direction) {
                issues.push({
                    edge: edgeKey,
                    faces: [faceList[0].faceIndex, faceList[1].faceIndex],
                    problem: 'misma orientación en arista compartida'
                });
            }
        } else if (faceList.length > 2) {
            issues.push({
                edge: edgeKey,
                faces: faceList.map(f => f.faceIndex),
                problem: 'arista compartida por más de 2 caras (non-manifold)'
            });
        }
    });
    
    return issues;
}

/**
 * Crea una clave única para una arista
 */
function makeEdgeKey(v1, v2) {
    return v1 < v2 ? `${v1}-${v2}` : `${v2}-${v1}`;
}

/**
 * Verifica si la malla es cerrada (watertight)
 * @param {Mesh} mesh - Malla a verificar
 * @returns {Object} Información sobre aristas abiertas
 */
function checkWatertight(mesh) {
    const edges = new Map();
    
    // Contar cuántas veces aparece cada arista
    mesh.faces.forEach(face => {
        for (let i = 0; i < 3; i++) {
            const v1 = face.vertices[i];
            const v2 = face.vertices[(i + 1) % 3];
            const edgeKey = makeEdgeKey(v1, v2);
            
            edges.set(edgeKey, (edges.get(edgeKey) || 0) + 1);
        }
    });
    
    // Contar aristas abiertas (aparecen solo 1 vez)
    let openEdges = 0;
    const openEdgesList = [];
    
    edges.forEach((count, edgeKey) => {
        if (count === 1) {
            openEdges++;
            openEdgesList.push(edgeKey);
        }
    });
    
    return {
        openEdges,
        totalEdges: edges.size,
        isWatertight: openEdges === 0,
        openEdgesList: openEdgesList.slice(0, 10) // Primeras 10
    };
}

/**
 * Genera un reporte detallado de la malla
 * @param {Mesh} mesh - Malla a analizar
 * @returns {Object} Reporte completo
 */
function generateMeshReport(mesh) {
    const validation = validateMesh(mesh);
    const stats = mesh.getStats();
    
    // Calcular bounding box
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    
    mesh.vertices.forEach(v => {
        minX = Math.min(minX, v.position[0]);
        minY = Math.min(minY, v.position[1]);
        minZ = Math.min(minZ, v.position[2]);
        maxX = Math.max(maxX, v.position[0]);
        maxY = Math.max(maxY, v.position[1]);
        maxZ = Math.max(maxZ, v.position[2]);
    });
    
    const boundingBox = {
        min: [minX, minY, minZ],
        max: [maxX, maxY, maxZ],
        size: [maxX - minX, maxY - minY, maxZ - minZ]
    };
    
    // Calcular área de superficie total
    let totalArea = 0;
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
        totalArea += area;
    });
    
    return {
        name: mesh.name,
        validation,
        stats,
        boundingBox,
        surfaceArea: totalArea,
        timestamp: new Date().toISOString()
    };
}

/**
 * Imprime un reporte en consola de forma legible
 */
function printMeshReport(mesh) {
    const report = generateMeshReport(mesh);
    
    console.log('\n' + '='.repeat(50));
    console.log(`REPORTE DE MALLA: ${report.name}`);
    console.log('='.repeat(50));
    
    console.log('\nESTADÍSTICAS:');
    console.log(`  Vértices: ${report.stats.vertices}`);
    console.log(`  Caras: ${report.stats.faces}`);
    console.log(`  Triángulos: ${report.stats.triangles}`);
    console.log(`  Aristas estimadas: ${report.stats.edges}`);
    console.log(`  Área de superficie: ${report.surfaceArea.toFixed(4)}`);
    
    console.log('\nBOUNDING BOX:');
    console.log(`  Min: (${report.boundingBox.min.map(v => v.toFixed(2)).join(', ')})`);
    console.log(`  Max: (${report.boundingBox.max.map(v => v.toFixed(2)).join(', ')})`);
    console.log(`  Size: (${report.boundingBox.size.map(v => v.toFixed(2)).join(', ')})`);
    
    console.log('\nVALIDACIÓN:');
    console.log(`  Estado: ${report.validation.valid ? '✓ VÁLIDA' : '✗ INVÁLIDA'}`);
    
    if (report.validation.issues.length === 0) {
        console.log('  No se encontraron problemas.');
    } else {
        console.log(`  Problemas encontrados: ${report.validation.issues.length}`);
        report.validation.issues.forEach((issue, i) => {
            console.log(`  ${i + 1}. [${issue.type}] ${issue.message}`);
        });
    }
    
    console.log('='.repeat(50) + '\n');
}

// Exportar funciones
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateMesh,
        findDuplicateVertices,
        verticesEqual,
        checkOrientation,
        checkWatertight,
        generateMeshReport,
        printMeshReport
    };
}