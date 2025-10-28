/**
 * GeoKids - Depurador de Mallas
 * Herramientas para visualizar y depurar mallas 3D
 */

/**
 * Clase principal del depurador
 */
class MeshDebugger {
    constructor(renderer) {
        this.renderer = renderer;
        this.enabled = true;
        this.options = {
            showVertexIndices: false,
            showFaceIndices: false,
            showNormals: false,
            showBoundingBox: false,
            showWireframe: true,
            showVertices: false,
            normalLength: 0.5,
            vertexSize: 5,
            colors: {
                vertex: '#ff0000',
                vertexIndex: '#ff0000',
                faceIndex: '#0000ff',
                normal: '#00ff00',
                boundingBox: '#ffff00',
                wireframe: '#333333'
            }
        };
    }

    /**
     * Dibuja índices de vértices
     */
    drawVertexIndices(mesh) {
        if (!this.options.showVertexIndices) return;

        mesh.vertices.forEach((vertex, index) => {
            const screenPos = this.renderer.project3DTo2D(vertex.position);
            
            // Fondo para el texto
            const text = index.toString();
            const ctx = this.renderer.ctx;
            ctx.font = '12px monospace';
            const metrics = ctx.measureText(text);
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fillRect(
                screenPos.x - 2,
                screenPos.y - 10,
                metrics.width + 4,
                14
            );
            
            // Texto
            ctx.fillStyle = this.options.colors.vertexIndex;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, screenPos.x, screenPos.y);
        });
    }

    /**
     * Dibuja índices de caras
     */
    drawFaceIndices(mesh) {
        if (!this.options.showFaceIndices) return;

        mesh.faces.forEach((face, faceIndex) => {
            // Calcular centro de la cara
            const v1 = mesh.vertices[face.vertices[0]].position;
            const v2 = mesh.vertices[face.vertices[1]].position;
            const v3 = mesh.vertices[face.vertices[2]].position;

            const center = [
                (v1[0] + v2[0] + v3[0]) / 3,
                (v1[1] + v2[1] + v3[1]) / 3,
                (v1[2] + v2[2] + v3[2]) / 3
            ];

            const screenPos = this.renderer.project3DTo2D(center);
            
            // Fondo
            const text = faceIndex.toString();
            const ctx = this.renderer.ctx;
            ctx.font = 'bold 11px monospace';
            const metrics = ctx.measureText(text);
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.fillRect(
                screenPos.x - metrics.width / 2 - 2,
                screenPos.y - 7,
                metrics.width + 4,
                14
            );
            
            // Texto
            ctx.fillStyle = this.options.colors.faceIndex;
            ctx.textAlign = 'center';
            ctx.fillText(text, screenPos.x, screenPos.y);
        });
    }

    /**
     * Dibuja las normales de las caras
     */
    drawNormals(mesh) {
        if (!this.options.showNormals) return;

        const length = this.options.normalLength;
        const ctx = this.renderer.ctx;

        mesh.faces.forEach(face => {
            // Calcular centro de la cara
            const v1 = mesh.vertices[face.vertices[0]].position;
            const v2 = mesh.vertices[face.vertices[1]].position;
            const v3 = mesh.vertices[face.vertices[2]].position;

            const center = [
                (v1[0] + v2[0] + v3[0]) / 3,
                (v1[1] + v2[1] + v3[1]) / 3,
                (v1[2] + v2[2] + v3[2]) / 3
            ];

            // Punto final de la normal
            const end = [
                center[0] + face.normal[0] * length,
                center[1] + face.normal[1] * length,
                center[2] + face.normal[2] * length
            ];

            // Proyectar
            const centerProj = this.renderer.project3DTo2D(center);
            const endProj = this.renderer.project3DTo2D(end);

            // Dibujar línea
            ctx.beginPath();
            ctx.moveTo(centerProj.x, centerProj.y);
            ctx.lineTo(endProj.x, endProj.y);
            ctx.strokeStyle = this.options.colors.normal;
            ctx.lineWidth = 2;
            ctx.stroke();

            // Dibujar punta de flecha
            const dx = endProj.x - centerProj.x;
            const dy = endProj.y - centerProj.y;
            const angle = Math.atan2(dy, dx);
            const arrowLength = 8;
            
            ctx.beginPath();
            ctx.moveTo(endProj.x, endProj.y);
            ctx.lineTo(
                endProj.x - arrowLength * Math.cos(angle - Math.PI / 6),
                endProj.y - arrowLength * Math.sin(angle - Math.PI / 6)
            );
            ctx.moveTo(endProj.x, endProj.y);
            ctx.lineTo(
                endProj.x - arrowLength * Math.cos(angle + Math.PI / 6),
                endProj.y - arrowLength * Math.sin(angle + Math.PI / 6)
            );
            ctx.strokeStyle = this.options.colors.normal;
            ctx.stroke();
        });
    }

    /**
     * Dibuja el bounding box de la malla
     */
    drawBoundingBox(mesh) {
        if (!this.options.showBoundingBox) return;
        if (mesh.vertices.length === 0) return;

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

        // 8 vértices del bounding box
        const corners = [
            [minX, minY, minZ],
            [maxX, minY, minZ],
            [maxX, maxY, minZ],
            [minX, maxY, minZ],
            [minX, minY, maxZ],
            [maxX, minY, maxZ],
            [maxX, maxY, maxZ],
            [minX, maxY, maxZ]
        ];

        // Proyectar vértices
        const projected = corners.map(c => this.renderer.project3DTo2D(c));

        const ctx = this.renderer.ctx;
        ctx.strokeStyle = this.options.colors.boundingBox;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);

        // Dibujar aristas del cubo
        const edges = [
            [0, 1], [1, 2], [2, 3], [3, 0], // Cara frontal
            [4, 5], [5, 6], [6, 7], [7, 4], // Cara trasera
            [0, 4], [1, 5], [2, 6], [3, 7]  // Conexiones
        ];

        edges.forEach(([i, j]) => {
            ctx.beginPath();
            ctx.moveTo(projected[i].x, projected[i].y);
            ctx.lineTo(projected[j].x, projected[j].y);
            ctx.stroke();
        });

        ctx.setLineDash([]); // Restaurar línea sólida
    }

    /**
     * Dibuja los vértices como puntos
     */
    drawVertices(mesh) {
        if (!this.options.showVertices) return;

        const ctx = this.renderer.ctx;
        const size = this.options.vertexSize;

        mesh.vertices.forEach(vertex => {
            const screenPos = this.renderer.project3DTo2D(vertex.position);
            
            ctx.fillStyle = this.options.colors.vertex;
            ctx.beginPath();
            ctx.arc(screenPos.x, screenPos.y, size, 0, Math.PI * 2);
            ctx.fill();
            
            // Borde blanco
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.stroke();
        });
    }

    /**
     * Dibuja el wireframe de la malla
     */
    drawWireframe(mesh) {
        if (!this.options.showWireframe) return;

        const ctx = this.renderer.ctx;
        ctx.strokeStyle = this.options.colors.wireframe;
        ctx.lineWidth = 1;

        mesh.faces.forEach(face => {
            const v1 = this.renderer.project3DTo2D(mesh.vertices[face.vertices[0]].position);
            const v2 = this.renderer.project3DTo2D(mesh.vertices[face.vertices[1]].position);
            const v3 = this.renderer.project3DTo2D(mesh.vertices[face.vertices[2]].position);

            ctx.beginPath();
            ctx.moveTo(v1.x, v1.y);
            ctx.lineTo(v2.x, v2.y);
            ctx.lineTo(v3.x, v3.y);
            ctx.closePath();
            ctx.stroke();
        });
    }

    /**
     * Renderiza todas las herramientas de debug activas
     */
    render(mesh) {
        if (!this.enabled) return;

        this.drawWireframe(mesh);
        this.drawBoundingBox(mesh);
        this.drawNormals(mesh);
        this.drawVertices(mesh);
        this.drawVertexIndices(mesh);
        this.drawFaceIndices(mesh);
    }

    /**
     * Muestra información de debug en consola
     */
    logMeshInfo(mesh) {
        console.group(`🔍 Debug Info: ${mesh.name}`);
        
        console.log('📊 Estadísticas:');
        console.table({
            'Vértices': mesh.vertices.length,
            'Caras': mesh.faces.length,
            'Triángulos': mesh.faces.length
        });

        // Bounding box
        if (mesh.vertices.length > 0) {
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

            console.log('📦 Bounding Box:');
            console.table({
                'Min': `(${minX.toFixed(2)}, ${minY.toFixed(2)}, ${minZ.toFixed(2)})`,
                'Max': `(${maxX.toFixed(2)}, ${maxY.toFixed(2)}, ${maxZ.toFixed(2)})`,
                'Size': `(${(maxX-minX).toFixed(2)}, ${(maxY-minY).toFixed(2)}, ${(maxZ-minZ).toFixed(2)})`
            });
        }

        // Primeros vértices
        if (mesh.vertices.length > 0) {
            console.log('📍 Primeros 5 vértices:');
            console.table(
                mesh.vertices.slice(0, 5).map((v, i) => ({
                    Index: i,
                    X: v.position[0].toFixed(3),
                    Y: v.position[1].toFixed(3),
                    Z: v.position[2].toFixed(3)
                }))
            );
        }

        // Primeras caras
        if (mesh.faces.length > 0) {
            console.log('🔺 Primeras 5 caras:');
            console.table(
                mesh.faces.slice(0, 5).map((f, i) => ({
                    Index: i,
                    V1: f.vertices[0],
                    V2: f.vertices[1],
                    V3: f.vertices[2],
                    Normal: `(${f.normal[0].toFixed(2)}, ${f.normal[1].toFixed(2)}, ${f.normal[2].toFixed(2)})`
                }))
            );
        }

        console.groupEnd();
    }

    /**
     * Compara dos mallas
     */
    compareMeshes(mesh1, mesh2) {
        console.group(`🔄 Comparación: ${mesh1.name} vs ${mesh2.name}`);
        
        console.table({
            Métrica: ['Vértices', 'Caras', 'Cambio %'],
            [mesh1.name]: [
                mesh1.vertices.length,
                mesh1.faces.length,
                '-'
            ],
            [mesh2.name]: [
                mesh2.vertices.length,
                mesh2.faces.length,
                '-'
            ],
            Diferencia: [
                mesh2.vertices.length - mesh1.vertices.length,
                mesh2.faces.length - mesh1.faces.length,
                ((mesh2.faces.length / mesh1.faces.length - 1) * 100).toFixed(1) + '%'
            ]
        });

        console.groupEnd();
    }

    /**
     * Exporta la malla a formato OBJ (texto)
     */
    exportToOBJ(mesh) {
        let obj = `# GeoKids Mesh Export: ${mesh.name}\n`;
        obj += `# Vertices: ${mesh.vertices.length}\n`;
        obj += `# Faces: ${mesh.faces.length}\n\n`;

        // Vértices
        mesh.vertices.forEach(v => {
            obj += `v ${v.position[0]} ${v.position[1]} ${v.position[2]}\n`;
        });

        obj += '\n';

        // Normales
        mesh.vertices.forEach(v => {
            obj += `vn ${v.normal[0]} ${v.normal[1]} ${v.normal[2]}\n`;
        });

        obj += '\n';

        // Caras (OBJ usa índices desde 1, no 0)
        mesh.faces.forEach(f => {
            obj += `f ${f.vertices[0]+1} ${f.vertices[1]+1} ${f.vertices[2]+1}\n`;
        });

        return obj;
    }

    /**
     * Descarga la malla como archivo OBJ
     */
    downloadAsOBJ(mesh, filename) {
        const obj = this.exportToOBJ(mesh);
        const blob = new Blob([obj], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || `${mesh.name}.obj`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log(`✅ Descargado: ${a.download}`);
    }

    /**
     * Genera un mapa de calor de las normales
     */
    visualizeNormalDirection(mesh) {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 400;
        const ctx = canvas.getContext('2d');
        
        // Fondo
        ctx.fillStyle = '#1e1e1e';
        ctx.fillRect(0, 0, 400, 400);
        
        // Título
        ctx.fillStyle = '#ffffff';
        ctx.font = '16px monospace';
        ctx.fillText('Normal Direction Heatmap', 10, 25);
        
        // Dibujar normales como vectores en 2D
        const centerX = 200;
        const centerY = 200;
        const scale = 80;
        
        mesh.faces.forEach((face, i) => {
            const nx = face.normal[0];
            const ny = face.normal[1];
            const nz = face.normal[2];
            
            // Color basado en dirección
            const r = Math.floor((nx + 1) * 127.5);
            const g = Math.floor((ny + 1) * 127.5);
            const b = Math.floor((nz + 1) * 127.5);
            
            ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
            ctx.lineWidth = 2;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(
                centerX + nx * scale,
                centerY - ny * scale
            );
            ctx.stroke();
        });
        
        // Leyenda
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px monospace';
        ctx.fillText('Red: +X, Green: +Y, Blue: +Z', 10, 390);
        
        return canvas;
    }

    /**
     * Toggle de opciones
     */
    toggle(option) {
        if (option in this.options) {
            this.options[option] = !this.options[option];
            console.log(`${option}: ${this.options[option] ? 'ON' : 'OFF'}`);
        }
    }
}

/**
 * Profiler para medir rendimiento
 */
class MeshProfiler {
    constructor() {
        this.timings = {};
        this.frameCount = 0;
        this.startTime = performance.now();
    }

    /**
     * Inicia medición de tiempo
     */
    start(label) {
        this.timings[label] = this.timings[label] || { times: [], total: 0 };
        this.timings[label].start = performance.now();
    }

    /**
     * Termina medición de tiempo
     */
    end(label) {
        if (this.timings[label] && this.timings[label].start) {
            const duration = performance.now() - this.timings[label].start;
            this.timings[label].times.push(duration);
            this.timings[label].total += duration;
            delete this.timings[label].start;
        }
    }

    /**
     * Incrementa contador de frames
     */
    frame() {
        this.frameCount++;
    }

    /**
     * Obtiene estadísticas
     */
    getStats() {
        const elapsed = (performance.now() - this.startTime) / 1000;
        const fps = this.frameCount / elapsed;
        
        const stats = {
            fps: fps.toFixed(1),
            frameCount: this.frameCount,
            elapsed: elapsed.toFixed(2),
            operations: {}
        };

        for (const [label, data] of Object.entries(this.timings)) {
            if (data.times.length > 0) {
                const avg = data.total / data.times.length;
                const min = Math.min(...data.times);
                const max = Math.max(...data.times);
                
                stats.operations[label] = {
                    calls: data.times.length,
                    avg: avg.toFixed(3) + 'ms',
                    min: min.toFixed(3) + 'ms',
                    max: max.toFixed(3) + 'ms'
                };
            }
        }

        return stats;
    }

    /**
     * Imprime estadísticas
     */
    printStats() {
        const stats = this.getStats();
        
        console.group('📊 Performance Stats');
        console.log(`FPS: ${stats.fps}`);
        console.log(`Frames: ${stats.frameCount}`);
        console.log(`Elapsed: ${stats.elapsed}s`);
        console.table(stats.operations);
        console.groupEnd();
    }

    /**
     * Reset del profiler
     */
    reset() {
        this.timings = {};
        this.frameCount = 0;
        this.startTime = performance.now();
    }
}

// Exportar
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        MeshDebugger,
        MeshProfiler
    };
}