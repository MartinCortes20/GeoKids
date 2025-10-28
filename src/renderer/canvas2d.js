/**
 * GeoKids - Renderizador Canvas 2D
 * Renderiza mallas 3D proyectadas a 2D usando Canvas API
 */

class Canvas2DRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Parámetros de cámara
        this.camera = {
            position: [0, 0, -5],
            rotation: [0, 0, 0],
            fov: 60,
            near: 0.1,
            far: 100
        };
        
        // Configuración de renderizado
        this.config = {
            wireframe: true,
            fillFaces: true,
            showNormals: false,
            backfaceCulling: true,
            backgroundColor: '#f0f0f0',
            wireframeColor: '#333333',
            normalColor: '#0066ff',
            lineWidth: 1
        };
        
        // Estado
        this.meshes = [];
    }

    /**
     * Limpia el canvas
     */
    clear() {
        this.ctx.fillStyle = this.config.backgroundColor;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * Agrega una malla para renderizar
     */
    addMesh(mesh) {
        this.meshes.push(mesh);
    }

    /**
     * Limpia la lista de mallas
     */
    clearMeshes() {
        this.meshes = [];
    }

    /**
     * Proyecta un punto 3D a 2D (proyección en perspectiva)
     */
    project3DTo2D(point3D) {
        // Aplicar transformación de cámara
        let x = point3D[0] - this.camera.position[0];
        let y = point3D[1] - this.camera.position[1];
        let z = point3D[2] - this.camera.position[2];

        // Proyección en perspectiva simple
        const distance = 5; // Distancia focal
        const scale = distance / (distance + z);

        // Convertir a coordenadas de pantalla
        const screenX = (x * scale * 200) + this.canvas.width / 2;
        const screenY = (-y * scale * 200) + this.canvas.height / 2;

        return {
            x: screenX,
            y: screenY,
            z: z,
            scale: scale
        };
    }

    /**
     * Verifica si una cara está mirando hacia la cámara
     */
    isFacingCamera(face, mesh) {
        // Calcular centro de la cara
        const v1 = mesh.vertices[face.vertices[0]].position;
        const v2 = mesh.vertices[face.vertices[1]].position;
        const v3 = mesh.vertices[face.vertices[2]].position;

        const center = [
            (v1[0] + v2[0] + v3[0]) / 3,
            (v1[1] + v2[1] + v3[1]) / 3,
            (v1[2] + v2[2] + v3[2]) / 3
        ];

        // Vector desde la cara hacia la cámara
        const toCamera = [
            this.camera.position[0] - center[0],
            this.camera.position[1] - center[1],
            this.camera.position[2] - center[2]
        ];

        // Producto punto con la normal
        const dot = 
            face.normal[0] * toCamera[0] +
            face.normal[1] * toCamera[1] +
            face.normal[2] * toCamera[2];

        return dot > 0;
    }

    /**
     * Calcula iluminación básica
     */
    calculateLighting(normal) {
        // Luz direccional simple
        const lightDir = [0.5, 0.5, -1];
        const lightIntensity = 0.8;
        const ambient = 0.3;

        // Normalizar dirección de luz
        const len = Math.sqrt(lightDir[0]**2 + lightDir[1]**2 + lightDir[2]**2);
        const normLight = lightDir.map(v => v / len);

        // Producto punto (Lambert)
        const dot = Math.max(0,
            normal[0] * normLight[0] +
            normal[1] * normLight[1] +
            normal[2] * normLight[2]
        );

        return ambient + (1 - ambient) * dot * lightIntensity;
    }

    /**
     * Renderiza una malla
     */
    renderMesh(mesh) {
        // Calcular normales si no existen
        if (mesh.faces.length > 0 && mesh.faces[0].normal[0] === 0 && 
            mesh.faces[0].normal[1] === 0 && mesh.faces[0].normal[2] === 0) {
            mesh.calculateAllNormals();
        }

        // Proyectar vértices
        const projectedVertices = mesh.vertices.map(v => this.project3DTo2D(v.position));

        // Ordenar caras por profundidad (painter's algorithm)
        const facesWithDepth = mesh.faces.map((face, index) => {
            const avgZ = (
                projectedVertices[face.vertices[0]].z +
                projectedVertices[face.vertices[1]].z +
                projectedVertices[face.vertices[2]].z
            ) / 3;
            return { face, index, depth: avgZ };
        });

        facesWithDepth.sort((a, b) => b.depth - a.depth);

        // Renderizar caras
        facesWithDepth.forEach(({ face }) => {
            // Backface culling
            if (this.config.backfaceCulling && !this.isFacingCamera(face, mesh)) {
                return;
            }

            const v1 = projectedVertices[face.vertices[0]];
            const v2 = projectedVertices[face.vertices[1]];
            const v3 = projectedVertices[face.vertices[2]];

            // Rellenar cara
            if (this.config.fillFaces) {
                this.ctx.beginPath();
                this.ctx.moveTo(v1.x, v1.y);
                this.ctx.lineTo(v2.x, v2.y);
                this.ctx.lineTo(v3.x, v3.y);
                this.ctx.closePath();

                // Calcular color con iluminación
                const lighting = this.calculateLighting(face.normal);
                const baseColor = mesh.vertices[face.vertices[0]].color;
                
                const r = Math.floor(baseColor[0] * 255 * lighting);
                const g = Math.floor(baseColor[1] * 255 * lighting);
                const b = Math.floor(baseColor[2] * 255 * lighting);
                
                this.ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
                this.ctx.fill();
            }

            // Dibujar wireframe
            if (this.config.wireframe) {
                this.ctx.beginPath();
                this.ctx.moveTo(v1.x, v1.y);
                this.ctx.lineTo(v2.x, v2.y);
                this.ctx.lineTo(v3.x, v3.y);
                this.ctx.closePath();
                
                this.ctx.strokeStyle = this.config.wireframeColor;
                this.ctx.lineWidth = this.config.lineWidth;
                this.ctx.stroke();
            }
        });

        // Dibujar normales si está activado
        if (this.config.showNormals) {
            this.drawNormals(mesh, projectedVertices);
        }
    }

    /**
     * Dibuja las normales de las caras
     */
    drawNormals(mesh, projectedVertices) {
        const normalLength = 0.5;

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
                center[0] + face.normal[0] * normalLength,
                center[1] + face.normal[1] * normalLength,
                center[2] + face.normal[2] * normalLength
            ];

            // Proyectar
            const centerProj = this.project3DTo2D(center);
            const endProj = this.project3DTo2D(end);

            // Dibujar línea
            this.ctx.beginPath();
            this.ctx.moveTo(centerProj.x, centerProj.y);
            this.ctx.lineTo(endProj.x, endProj.y);
            this.ctx.strokeStyle = this.config.normalColor;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            // Dibujar punta de flecha
            const dx = endProj.x - centerProj.x;
            const dy = endProj.y - centerProj.y;
            const angle = Math.atan2(dy, dx);
            
            this.ctx.beginPath();
            this.ctx.moveTo(endProj.x, endProj.y);
            this.ctx.lineTo(
                endProj.x - 10 * Math.cos(angle - Math.PI / 6),
                endProj.y - 10 * Math.sin(angle - Math.PI / 6)
            );
            this.ctx.moveTo(endProj.x, endProj.y);
            this.ctx.lineTo(
                endProj.x - 10 * Math.cos(angle + Math.PI / 6),
                endProj.y - 10 * Math.sin(angle + Math.PI / 6)
            );
            this.ctx.stroke();
        });
    }

    /**
     * Renderiza todas las mallas
     */
    render() {
        this.clear();
        this.meshes.forEach(mesh => this.renderMesh(mesh));
    }

    /**
     * Rota la cámara
     */
    rotateCamera(dx, dy) {
        this.camera.rotation[0] += dy * 0.01;
        this.camera.rotation[1] += dx * 0.01;
    }

    /**
     * Mueve la cámara
     */
    moveCamera(dx, dy, dz) {
        this.camera.position[0] += dx;
        this.camera.position[1] += dy;
        this.camera.position[2] += dz;
    }

    /**
     * Dibuja texto en pantalla
     */
    drawText(text, x, y, options = {}) {
        const {
            color = '#000000',
            size = 12,
            font = 'Arial',
            align = 'left'
        } = options;

        this.ctx.fillStyle = color;
        this.ctx.font = `${size}px ${font}`;
        this.ctx.textAlign = align;
        this.ctx.fillText(text, x, y);
    }

    /**
     * Dibuja información de debug
     */
    drawDebugInfo() {
        const info = [
            `Mallas: ${this.meshes.length}`,
            `Cámara: (${this.camera.position.map(v => v.toFixed(1)).join(', ')})`,
            `Wireframe: ${this.config.wireframe ? 'ON' : 'OFF'}`,
            `Normales: ${this.config.showNormals ? 'ON' : 'OFF'}`,
            `Backface Culling: ${this.config.backfaceCulling ? 'ON' : 'OFF'}`
        ];

        info.forEach((line, i) => {
            this.drawText(line, 10, 20 + i * 15, { size: 12, color: '#333' });
        });
    }

    /**
     * Redimensiona el canvas
     */
    resize(width, height) {
        this.canvas.width = width;
        this.canvas.height = height;
    }
}

// Exportar
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Canvas2DRenderer };
}