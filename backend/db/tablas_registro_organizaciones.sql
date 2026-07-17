-- Tablas de registro para PetAdopt en PostgreSQL
-- Adoptantes siguen en usuarios.
-- Refugios y veterinarias tienen tablas propias.

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombres TEXT NOT NULL,
  apellidos TEXT NOT NULL,
  correo TEXT UNIQUE NOT NULL,
  telefono TEXT NOT NULL,
  tipo_cuenta TEXT NOT NULL DEFAULT 'adoptante',
  direccion_zona TEXT NOT NULL,
  password TEXT NOT NULL,
  foto_fachada TEXT,
  fecha_registro TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refugios (
  id SERIAL PRIMARY KEY,
  nombre_organizacion TEXT NOT NULL,
  representante TEXT NOT NULL,
  correo TEXT UNIQUE NOT NULL,
  telefono TEXT NOT NULL,
  direccion_zona TEXT NOT NULL,
  password TEXT NOT NULL,
  foto_fachada TEXT,
  estado_aprobacion TEXT NOT NULL DEFAULT 'activo',
  fecha_registro TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS veterinarias (
  id SERIAL PRIMARY KEY,
  nombre_organizacion TEXT NOT NULL,
  representante TEXT NOT NULL,
  correo TEXT UNIQUE NOT NULL,
  telefono TEXT NOT NULL,
  direccion_zona TEXT NOT NULL,
  password TEXT NOT NULL,
  foto_fachada TEXT,
  estado_aprobacion TEXT NOT NULL DEFAULT 'activo',
  fecha_registro TIMESTAMP NOT NULL DEFAULT NOW()
);
