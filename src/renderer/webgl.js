/**
 * GeoKids - Renderizador WebGL
 * Renderiza mallas 3D usando WebGL con iluminación y shaders
 */

class WebGLRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        
        if (!this.gl) {
            throw new Error('WebGL no está soportado en este navegador');
        }

        // Configuración inicial
        this.gl.enable(this.gl.DEPTH_TEST);
        this.gl.enable(this.gl.CULL_FACE);
        this.gl.cullFace(this.gl.BACK);
        
        // Cámara
        this.camera = {
            position: [0, 0, 5],
            target: [0, 0, 0],
            up: [0, 1, 0],
            fov: 60 * Math.PI / 180,
            near: 0.1,
            far: 100
        };

        // Luz
        this.light = {
            direction: [0.5, 0.7, 1.0],
            ambient: [0.3, 0.3, 0.3],
            diffuse: [0.8, 0.8, 0.8],
            specular: [1.0, 1.0, 1.0]
        };

        // Estado
        this.meshBuffers = new Map();
        this.shaderProgram = null;
        
        this.initShaders();
    }

    /**
     * Inicializa los shaders
     */
    initShaders() {
        const vertexShaderSource = `
            attribute vec3 aPosition;
            attribute vec3 aNormal;
            attribute vec4 aColor;
            
            uniform mat4 uModelMatrix;
            uniform mat4 uViewMatrix;
            uniform mat4 uProjectionMatrix;
            uniform mat4 uNormalMatrix;
            
            varying vec3 vNormal;
            varying vec3 vPosition;
            varying vec4 vColor;
            
            void main() {
                vec4 worldPosition = uModelMatrix * vec4(aPosition, 1.0);
                vPosition = worldPosition.xyz;
                vNormal = mat3(uNormalMatrix) * aNormal;
                vColor = aColor;
                
                gl_Position = uProjectionMatrix * uViewMatrix * worldPosition;
            }
        `;

        const fragmentShaderSource = `
            precision mediump float;
            
            uniform vec3 uLightDirection;
            uniform vec3 uAmbientLight;
            uniform vec3 uDiffuseLight;
            uniform vec3 uCameraPosition;
            
            varying vec3 vNormal;
            varying vec3 vPosition;
            varying vec4 vColor;
            
            void main() {
                // Normalizar vectores
                vec3 normal = normalize(vNormal);
                vec3 lightDir = normalize(uLightDirection);
                
                // Componente ambiental
                vec3 ambient = uAmbientLight * vColor.rgb;
                
                // Componente difusa (Lambert)
                float diff = max(dot(normal, lightDir), 0.0);
                vec3 diffuse = uDiffuseLight * diff * vColor.rgb;
                
                // Componente especular (Phong)
                vec3 viewDir = normalize(uCameraPosition - vPosition);
                vec3 reflectDir = reflect(-lightDir, normal);
                float spec = pow(max(dot(viewDir, reflectDir), 0.0), 32.0);
                vec3 specular = vec3(0.3) * spec;
                
                // Color final
                vec3 result = ambient + diffuse + specular;
                gl_FragColor = vec4(result, vColor.a);
            }
        `;

        const vertexShader = this.compileShader(vertexShaderSource, this.gl.VERTEX_SHADER);
        const fragmentShader = this.compileShader(fragmentShaderSource, this.gl.FRAGMENT_SHADER);
        
        this.shaderProgram = this.createProgram(vertexShader, fragmentShader);
        
        // Obtener ubicaciones de atributos y uniforms
        this.locations = {
            attributes: {
                position: this.gl.getAttribLocation(this.shaderProgram, 'aPosition'),
                normal: this.gl.getAttribLocation(this.shaderProgram, 'aNormal'),
                color: this.gl.getAttribLocation(this.shaderProgram, 'aColor')
            },
            uniforms: {
                modelMatrix: this.gl.getUniformLocation(this.shaderProgram, 'uModelMatrix'),
                viewMatrix: this.gl.getUniformLocation(this.shaderProgram, 'uViewMatrix'),
                projectionMatrix: this.gl.getUniformLocation(this.shaderProgram, 'uProjectionMatrix'),
                normalMatrix: this.gl.getUniformLocation(this.shaderProgram, 'uNormalMatrix'),
                lightDirection: this.gl.getUniformLocation(this.shaderProgram, 'uLightDirection'),
                ambientLight: this.gl.getUniformLocation(this.shaderProgram, 'uAmbientLight'),
                diffuseLight: this.gl.getUniformLocation(this.shaderProgram, 'uDiffuseLight'),
                cameraPosition: this.gl.getUniformLocation(this.shaderProgram, 'uCameraPosition')
            }
        };
    }

    /**
     * Compila un shader
     */
    compileShader(source, type) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);

        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            console.error('Error compilando shader:', this.gl.getShaderInfoLog(shader));
            this.gl.deleteShader(shader);
            return null;
        }

        return shader;
    }

    /**
     * Crea un programa de shaders
     */
    createProgram(vertexShader, fragmentShader) {
        const program = this.gl.createProgram();
        this.gl.attachShader(program, vertexShader);
        this.gl.attachShader(program, fragmentShader);
        this.gl.linkProgram(program);

        if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
            console.error('Error enlazando programa:', this.gl.getProgramInfoLog(program));
            this.gl.deleteProgram(program);
            return null;
        }

        return program;
    }

    /**
     * Crea buffers para una malla
     */
    createMeshBuffers(mesh) {
        const bufferData = mesh.toBufferData();
        
        // Buffer de posiciones
        const positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
        this.gl.bufferData(
            this.gl.ARRAY_BUFFER,
            new Float32Array(bufferData.vertexData),
            this.gl.STATIC_DRAW
        );

        // Buffer de normales
        const normalBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, normalBuffer);
        this.gl.bufferData(
            this.gl.ARRAY_BUFFER,
            new Float32Array(bufferData.normalData),
            this.gl.STATIC_DRAW
        );

        // Buffer de colores
        const colorBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, colorBuffer);
        this.gl.bufferData(
            this.gl.ARRAY_BUFFER,
            new Float32Array(bufferData.colorData),
            this.gl.STATIC_DRAW
        );

        return {
            position: positionBuffer,
            normal: normalBuffer,
            color: colorBuffer,
            vertexCount: bufferData.vertexCount
        };
    }

    /**
     * Agrega una malla para renderizar
     */
    addMesh(mesh) {
        const buffers = this.createMeshBuffers(mesh);
        this.meshBuffers.set(mesh, buffers);
    }

    /**
     * Elimina una malla
     */
    removeMesh(mesh) {
        const buffers = this.meshBuffers.get(mesh);
        if (buffers) {
            this.gl.deleteBuffer(buffers.position);
            this.gl.deleteBuffer(buffers.normal);
            this.gl.deleteBuffer(buffers.color);
            this.meshBuffers.delete(mesh);
        }
    }

    /**
     * Limpia todas las mallas
     */
    clearMeshes() {
        this.meshBuffers.forEach((buffers, mesh) => {
            this.removeMesh(mesh);
        });
    }

    /**
     * Crea matriz de vista (lookAt)
     */
    createViewMatrix() {
        const eye = this.camera.position;
        const target = this.camera.target;
        const up = this.camera.up;

        // Calcular vectores del sistema de coordenadas de la cámara
        const zAxis = this.normalize([
            eye[0] - target[0],
            eye[1] - target[1],
            eye[2] - target[2]
        ]);

        const xAxis = this.normalize(this.cross(up, zAxis));
        const yAxis = this.cross(zAxis, xAxis);

        return [
            xAxis[0], yAxis[0], zAxis[0], 0,
            xAxis[1], yAxis[1], zAxis[1], 0,
            xAxis[2], yAxis[2], zAxis[2], 0,
            -this.dot(xAxis, eye), -this.dot(yAxis, eye), -this.dot(zAxis, eye), 1
        ];
    }

    /**
     * Crea matriz de proyección en perspectiva
     */
    createProjectionMatrix() {
        const aspect = this.canvas.width / this.canvas.height;
        const fov = this.camera.fov;
        const near = this.camera.near;
        const far = this.camera.far;

        const f = 1.0 / Math.tan(fov / 2);
        const rangeInv = 1.0 / (near - far);

        return [
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (near + far) * rangeInv, -1,
            0, 0, near * far * rangeInv * 2, 0
        ];
    }

    /**
     * Crea matriz de modelo para una malla
     */
    createModelMatrix(mesh) {
        const t = mesh.transform;
        
        // Matriz de traslación
        const translation = this.translationMatrix(t.position[0], t.position[1], t.position[2]);
        
        // Matrices de rotación
        const rotX = this.rotationXMatrix(t.rotation[0]);
        const rotY = this.rotationYMatrix(t.rotation[1]);
        const rotZ = this.rotationZMatrix(t.rotation[2]);
        
        // Matriz de escala
        const scale = this.scalingMatrix(t.scale[0], t.scale[1], t.scale[2]);
        
        // Combinar transformaciones: T * Rz * Ry * Rx * S
        let result = this.multiplyMatrices(translation, rotZ);
        result = this.multiplyMatrices(result, rotY);
        result = this.multiplyMatrices(result, rotX);
        result = this.multiplyMatrices(result, scale);
        
        return result;
    }

    /**
     * Renderiza todas las mallas
     */
    render() {
        const gl = this.gl;
        
        // Limpiar buffers
        gl.clearColor(0.1, 0.1, 0.15, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        
        // Usar programa de shaders
        gl.useProgram(this.shaderProgram);
        
        // Matrices de vista y proyección
        const viewMatrix = this.createViewMatrix();
        const projectionMatrix = this.createProjectionMatrix();
        
        // Establecer uniforms globales
        gl.uniform3fv(this.locations.uniforms.lightDirection, this.light.direction);
        gl.uniform3fv(this.locations.uniforms.ambientLight, this.light.ambient);
        gl.uniform3fv(this.locations.uniforms.diffuseLight, this.light.diffuse);
        gl.uniform3fv(this.locations.uniforms.cameraPosition, this.camera.position);
        
        gl.uniformMatrix4fv(this.locations.uniforms.viewMatrix, false, viewMatrix);
        gl.uniformMatrix4fv(this.locations.uniforms.projectionMatrix, false, projectionMatrix);
        
        // Renderizar cada malla
        this.meshBuffers.forEach((buffers, mesh) => {
            // Matriz de modelo
            const modelMatrix = this.createModelMatrix(mesh);
            gl.uniformMatrix4fv(this.locations.uniforms.modelMatrix, false, modelMatrix);
            
            // Matriz de normales (inversa transpuesta de la matriz de modelo)
            const normalMatrix = this.normalMatrix(modelMatrix);
            gl.uniformMatrix4fv(this.locations.uniforms.normalMatrix, false, normalMatrix);
            
            // Configurar atributos
            // Posiciones
            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.position);
            gl.enableVertexAttribArray(this.locations.attributes.position);
            gl.vertexAttribPointer(this.locations.attributes.position, 3, gl.FLOAT, false, 0, 0);
            
            // Normales
            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.normal);
            gl.enableVertexAttribArray(this.locations.attributes.normal);
            gl.vertexAttribPointer(this.locations.attributes.normal, 3, gl.FLOAT, false, 0, 0);
            
            // Colores
            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.color);
            gl.enableVertexAttribArray(this.locations.attributes.color);
            gl.vertexAttribPointer(this.locations.attributes.color, 4, gl.FLOAT, false, 0, 0);
            
            // Dibujar
            gl.drawArrays(gl.TRIANGLES, 0, buffers.vertexCount);
        });
    }

    // ========== Utilidades matemáticas ==========

    translationMatrix(x, y, z) {
        return [
            1, 0, 0, 0,
            0, 1, 0, 0,
            0, 0, 1, 0,
            x, y, z, 1
        ];
    }

    rotationXMatrix(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        return [
            1, 0, 0, 0,
            0, c, s, 0,
            0, -s, c, 0,
            0, 0, 0, 1
        ];
    }

    rotationYMatrix(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        return [
            c, 0, -s, 0,
            0, 1, 0, 0,
            s, 0, c, 0,
            0, 0, 0, 1
        ];
    }

    rotationZMatrix(angle) {
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        return [
            c, s, 0, 0,
            -s, c, 0, 0,
            0, 0, 1, 0,
            0, 0, 0, 1
        ];
    }

    scalingMatrix(sx, sy, sz) {
        return [
            sx, 0, 0, 0,
            0, sy, 0, 0,
            0, 0, sz, 0,
            0, 0, 0, 1
        ];
    }

    multiplyMatrices(a, b) {
        const result = new Array(16);
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 4; col++) {
                result[row * 4 + col] = 
                    a[row * 4 + 0] * b[0 * 4 + col] +
                    a[row * 4 + 1] * b[1 * 4 + col] +
                    a[row * 4 + 2] * b[2 * 4 + col] +
                    a[row * 4 + 3] * b[3 * 4 + col];
            }
        }
        return result;
    }

    normalMatrix(modelMatrix) {
        // Simplificación: usar solo la parte 3x3 superior izquierda
        // Para una implementación completa, calcular la inversa transpuesta
        return modelMatrix;
    }

    cross(a, b) {
        return [
            a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0]
        ];
    }

    dot(a, b) {
        return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    }

    normalize(v) {
        const length = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
        if (length === 0) return [0, 0, 0];
        return [v[0] / length, v[1] / length, v[2] / length];
    }

    /**
     * Redimensiona el canvas y viewport
     */
    resize(width, height) {
        this.canvas.width = width;
        this.canvas.height = height;
        this.gl.viewport(0, 0, width, height);
    }

    /**
     * Establece color de fondo
     */
    setBackgroundColor(r, g, b, a = 1) {
        this.gl.clearColor(r, g, b, a);
    }

    /**
     * Habilita/deshabilita wireframe (no disponible en WebGL sin extensión)
     */
    setWireframe(enabled) {
        console.warn('Wireframe mode no está disponible en WebGL estándar');
    }
}

// Exportar
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WebGLRenderer };
}