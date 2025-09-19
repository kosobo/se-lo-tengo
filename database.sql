
-- Primero, borramos las tablas en el orden inverso a su creación para evitar problemas con las llaves foráneas.
DROP TABLE IF EXISTS postulaciones;
DROP TABLE IF EXISTS calificaciones;
DROP TABLE IF EXISTS publicaciones;
DROP TABLE IF EXISTS perfiles;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS roles;

-- Tabla de Roles: Define los tipos de usuario (trabajador, empleador, mixto).
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL -- ej: 'trabajador', 'empleador', 'mixto'
);

-- Insertamos los roles básicos que la aplicación necesita.
INSERT INTO roles (nombre) VALUES ('trabajador'), ('empleador'), ('mixto');

-- Tabla de Usuarios: Almacena la información básica de inicio de sesión y el rol de cada usuario.
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- El hash de la contraseña.
    rol_id INT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT, -- Un usuario debe tener un rol.
    fecha_registro TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Perfiles: Almacena información adicional del perfil de un usuario.
CREATE TABLE perfiles (
    usuario_id INT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
    foto_perfil_url TEXT,
    biografia TEXT,
    habilidades TEXT[], -- Un array de strings, ej: ARRAY['carpintería', 'electricidad']
    disponibilidad VARCHAR(100), -- ej: 'inmediata', 'fines de semana'
    ubicacion VARCHAR(255)
);

-- Tabla de Publicaciones: Para vacantes de empleo o servicios ofrecidos.
CREATE TABLE publicaciones (
    id SERIAL PRIMARY KEY,
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo VARCHAR(50) NOT NULL CHECK (tipo IN ('servicio', 'vacante')), -- Tipo de publicación
    titulo VARCHAR(255) NOT NULL,
    descripcion TEXT NOT NULL,
    ubicacion VARCHAR(255),
    salario NUMERIC(10, 2), -- Para vacantes
    tipo_contrato VARCHAR(100), -- ej: 'tiempo completo', 'por horas'
    categoria VARCHAR(100), -- ej: 'construcción', 'limpieza'
    activa BOOLEAN DEFAULT TRUE, -- Para archivar publicaciones sin borrarlas.
    fecha_publicacion TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Calificaciones: Donde los empleadores califican a los trabajadores.
CREATE TABLE calificaciones (
    id SERIAL PRIMARY KEY,
    trabajador_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    empleador_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    puntuacion INT NOT NULL CHECK (puntuacion >= 1 AND puntuacion <= 5),
    comentario TEXT,
    fecha_calificacion TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (trabajador_id, empleador_id) -- Un empleador solo puede calificar una vez a un trabajador.
);

-- Tabla de Postulaciones: Registra qué trabajador se ha postulado a qué vacante.
CREATE TABLE postulaciones (
    id SERIAL PRIMARY KEY,
    publicacion_id INT NOT NULL REFERENCES publicaciones(id) ON DELETE CASCADE,
    postulante_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    fecha_postulacion TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (publicacion_id, postulante_id) -- Un usuario solo puede postularse una vez a la misma vacante.
);

-- Índices para mejorar el rendimiento de las consultas más comunes.
CREATE INDEX ON usuarios (rol_id);
CREATE INDEX ON publicaciones (usuario_id);
CREATE INDEX ON publicaciones (tipo);
CREATE INDEX ON calificaciones (trabajador_id);
CREATE INDEX ON calificaciones (empleador_id);
CREATE INDEX ON postulaciones (publicacion_id);
CREATE INDEX ON postulaciones (postulante_id);

