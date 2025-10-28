/**
 * GeoKids - Generadores de Primitivas 3D
 * Funciones para crear mallas de figuras geométricas básicas
 */

/**
 * Crea una malla de cubo
 * @param {number} size - Tamaño del cubo (longitud de arista)
 * @returns {Mesh} Malla del cubo
 */
function createCubeMesh(size = 1) {
    const mesh = new Mesh("Cubo");
    const s = size / 2;
    
    // 8 vértices del cubo
    const v0 = mesh.addVertex(-s, -s, -s); // 0: frontal-inferior-izquierdo
    const v1 = mesh.addVertex( s, -s, -s); // 1: frontal-inferior-derecho
    const v2 = mesh.addVertex( s,  s, -s); // 2: frontal-superior-derecho
    const v3 = mesh.addVertex(-s,  s, -s); // 3: frontal-superior-izquierdo
    const v4 = mesh.addVertex(-s, -s,  s); // 4: trasero-inferior-izquierdo
    const v5 = mesh.addVertex( s, -s,  s); // 5: trasero-inferior-derecho
    const v6 = mesh.addVertex( s,  s,  s); // 6: trasero-superior-derecho
    const v7 = mesh.addVertex(-s,  s,  s); // 7: trasero-superior-izquierdo
    
    // 12 triángulos (2 por cada cara del cubo)
    // Cara frontal (Z negativo)
    mesh.addFace(v0, v1, v2);
    mesh.addFace(v0, v2, v3);
    
    // Cara trasera (Z positivo)
    mesh.addFace(v5, v4, v7);
    mesh.addFace(v5, v7, v6);
    
    // Cara superior (Y positivo)
    mesh.addFace(v3, v2, v6);
    mesh.addFace(v3, v6, v7);
    
    // Cara inferior (Y negativo)
    mesh.addFace(v4, v5, v1);
    mesh.addFace(v4, v1, v0);
    
    // Cara derecha (X positivo)
    mesh.addFace(v1, v5, v6);
    mesh.addFace(v1, v6, v2);
    
    // Cara izquierda (X negativo)
    mesh.addFace(v4, v0, v3);
    mesh.addFace(v4, v3, v7);
    
    mesh.calculateAllNormals();
    return mesh;
}

/**
 * Crea una malla de pirámide
 * @param {number} baseSize - Tamaño de la base cuadrada
 * @param {number} height - Altura de la pirámide
 * @returns {Mesh} Malla de la pirámide
 */
function createPyramidMesh(baseSize = 1, height = 1) {
    const mesh = new Mesh("Pirámide");
    const s = baseSize / 2;
    
    // 5 vértices (4 de la base + 1 ápice)
    const v0 = mesh.addVertex(-s, 0, -s); // Base: frontal-izquierda
    const v1 = mesh.addVertex( s, 0, -s); // Base: frontal-derecha
    const v2 = mesh.addVertex( s, 0,  s); // Base: trasera-derecha
    const v3 = mesh.addVertex(-s, 0,  s); // Base: trasera-izquierda
    const v4 = mesh.addVertex( 0, height, 0); // Ápice
    
    // Base (2 triángulos)
    mesh.addFace(v0, v2, v1);
    mesh.addFace(v0, v3, v2);
    
    // Caras laterales (4 triángulos)
    mesh.addFace(v0, v1, v4); // Frontal
    mesh.addFace(v1, v2, v4); // Derecha
    mesh.addFace(v2, v3, v4); // Trasera
    mesh.addFace(v3, v0, v4); // Izquierda
    
    mesh.calculateAllNormals();
    return mesh;
}

/**
 * Crea una malla de esfera usando parametrización por latitud/longitud
 * @param {number} radius - Radio de la esfera
 * @param {number} segments - Número de segmentos horizontales (longitud)
 * @param {number} rings - Número de anillos verticales (latitud)
 * @returns {Mesh} Malla de la esfera
 */
function createSphereMesh(radius = 1, segments = 16, rings = 16) {
    const mesh = new Mesh("Esfera");
    
    // Generar vértices
    for (let ring = 0; ring <= rings; ring++) {
        const phi = (ring / rings) * Math.PI; // 0 a π (de polo norte a sur)
        const y = radius * Math.cos(phi);
        const ringRadius = radius * Math.sin(phi);
        
        for (let seg = 0; seg <= segments; seg++) {
            const theta = (seg / segments) * 2 * Math.PI; // 0 a 2π (alrededor)
            const x = ringRadius * Math.cos(theta);
            const z = ringRadius * Math.sin(theta);
            
            mesh.addVertex(x, y, z);
        }
    }
    
    // Generar caras (dos triángulos por cada cuadrilátero)
    for (let ring = 0; ring < rings; ring++) {
        for (let seg = 0; seg < segments; seg++) {
            const current = ring * (segments + 1) + seg;
            const next = current + segments + 1;
            
            // Primer triángulo del cuadrilátero
            mesh.addFace(current, next, current + 1);
            
            // Segundo triángulo del cuadrilátero
            mesh.addFace(current + 1, next, next + 1);
        }
    }
    
    mesh.calculateAllNormals();
    mesh.calculateSmoothNormals(); // Normales suavizadas para esfera
    return mesh;
}

/**
 * Crea una malla de cilindro
 * @param {number} radius - Radio del cilindro
 * @param {number} height - Altura del cilindro
 * @param {number} segments - Número de segmentos alrededor del cilindro
 * @returns {Mesh} Malla del cilindro
 */
function createCylinderMesh(radius = 1, height = 2, segments = 16) {
    const mesh = new Mesh("Cilindro");
    const halfHeight = height / 2;
    
    // Vértices del círculo superior
    for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * 2 * Math.PI;
        const x = radius * Math.cos(theta);
        const z = radius * Math.sin(theta);
        mesh.addVertex(x, halfHeight, z);
    }
    
    // Vértices del círculo inferior
    for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * 2 * Math.PI;
        const x = radius * Math.cos(theta);
        const z = radius * Math.sin(theta);
        mesh.addVertex(x, -halfHeight, z);
    }
    
    // Centro de la tapa superior
    const topCenter = mesh.addVertex(0, halfHeight, 0);
    
    // Centro de la tapa inferior
    const bottomCenter = mesh.addVertex(0, -halfHeight, 0);
    
    // Caras laterales (dos triángulos por segmento)
    for (let i = 0; i < segments; i++) {
        const top1 = i;
        const top2 = i + 1;
        const bottom1 = i + segments + 1;
        const bottom2 = i + segments + 2;
        
        mesh.addFace(top1, bottom1, top2);
        mesh.addFace(top2, bottom1, bottom2);
    }
    
    // Tapa superior (triángulos desde el centro)
    for (let i = 0; i < segments; i++) {
        mesh.addFace(topCenter, i, i + 1);
    }
    
    // Tapa inferior (triángulos desde el centro, invertidos)
    for (let i = 0; i < segments; i++) {
        const idx1 = segments + 1 + i;
        const idx2 = segments + 1 + i + 1;
        mesh.addFace(bottomCenter, idx2, idx1);
    }
    
    mesh.calculateAllNormals();
    return mesh;
}

/**
 * Crea una malla de cono
 * @param {number} radius - Radio de la base
 * @param {number} height - Altura del cono
 * @param {number} segments - Número de segmentos alrededor de la base
 * @returns {Mesh} Malla del cono
 */
function createConeMesh(radius = 1, height = 2, segments = 16) {
    const mesh = new Mesh("Cono");
    
    // Vértices de la base circular
    for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * 2 * Math.PI;
        const x = radius * Math.cos(theta);
        const z = radius * Math.sin(theta);
        mesh.addVertex(x, 0, z);
    }
    
    // Centro de la base
    const baseCenter = mesh.addVertex(0, 0, 0);
    
    // Vértice superior (ápice)
    const apex = mesh.addVertex(0, height, 0);
    
    // Caras laterales (triángulos desde la base al ápice)
    for (let i = 0; i < segments; i++) {
        mesh.addFace(i, i + 1, apex);
    }
    
    // Base (triángulos desde el centro, invertidos para normal correcta)
    for (let i = 0; i < segments; i++) {
        mesh.addFace(baseCenter, i + 1, i);
    }
    
    mesh.calculateAllNormals();
    return mesh;
}

/**
 * Crea un plano rectangular
 * @param {number} width - Ancho del plano
 * @param {number} height - Alto del plano
 * @param {number} segmentsW - Subdivisiones horizontales
 * @param {number} segmentsH - Subdivisiones verticales
 * @returns {Mesh} Malla del plano
 */
function createPlaneMesh(width = 2, height = 2, segmentsW = 1, segmentsH = 1) {
    const mesh = new Mesh("Plano");
    const halfW = width / 2;
    const halfH = height / 2;
    
    // Generar vértices en cuadrícula
    for (let y = 0; y <= segmentsH; y++) {
        for (let x = 0; x <= segmentsW; x++) {
            const px = -halfW + (x / segmentsW) * width;
            const pz = -halfH + (y / segmentsH) * height;
            mesh.addVertex(px, 0, pz);
        }
    }
    
    // Generar caras
    for (let y = 0; y < segmentsH; y++) {
        for (let x = 0; x < segmentsW; x++) {
            const i = y * (segmentsW + 1) + x;
            const i1 = i;
            const i2 = i + 1;
            const i3 = i + segmentsW + 1;
            const i4 = i + segmentsW + 2;
            
            // Dos triángulos por cuadrado
            mesh.addFace(i1, i3, i2);
            mesh.addFace(i2, i3, i4);
        }
    }
    
    mesh.calculateAllNormals();
    return mesh;
}

/**
 * Crea un toro (dona)
 * @param {number} majorRadius - Radio mayor (del centro al tubo)
 * @param {number} minorRadius - Radio menor (del tubo)
 * @param {number} majorSegments - Segmentos alrededor del círculo mayor
 * @param {number} minorSegments - Segmentos alrededor del tubo
 * @returns {Mesh} Malla del toro
 */
function createTorusMesh(majorRadius = 1, minorRadius = 0.3, majorSegments = 24, minorSegments = 12) {
    const mesh = new Mesh("Toro");
    
    // Generar vértices
    for (let i = 0; i <= majorSegments; i++) {
        const theta = (i / majorSegments) * 2 * Math.PI;
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);
        
        for (let j = 0; j <= minorSegments; j++) {
            const phi = (j / minorSegments) * 2 * Math.PI;
            const cosPhi = Math.cos(phi);
            const sinPhi = Math.sin(phi);
            
            const x = (majorRadius + minorRadius * cosPhi) * cosTheta;
            const y = minorRadius * sinPhi;
            const z = (majorRadius + minorRadius * cosPhi) * sinTheta;
            
            mesh.addVertex(x, y, z);
        }
    }
    
    // Generar caras
    for (let i = 0; i < majorSegments; i++) {
        for (let j = 0; j < minorSegments; j++) {
            const a = i * (minorSegments + 1) + j;
            const b = a + minorSegments + 1;
            const c = a + 1;
            const d = b + 1;
            
            mesh.addFace(a, b, c);
            mesh.addFace(c, b, d);
        }
    }
    
    mesh.calculateAllNormals();
    mesh.calculateSmoothNormals();
    return mesh;
}

// Exportar funciones
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        createCubeMesh,
        createPyramidMesh,
        createSphereMesh,
        createCylinderMesh,
        createConeMesh,
        createPlaneMesh,
        createTorusMesh
    };
}