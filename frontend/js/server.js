const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
// Límite aumentado: las imágenes en Base64 pesan ~33% más que el archivo
// original, por lo que el límite por defecto de Express (100kb) no alcanza.
app.use(express.json({ limit: '5mb' }));

// ==========================================
// CONFIGURACIÓN DE LA CONEXIÓN A POSTGRESQL
// ==========================================
const pool = new Pool({
  host: 'localhost',
  user: 'postgres',
  password: 'alumno',
  database: 'petadopt',
  port: 5432, // Puerto de tu base de datos PostgreSQL
});

async function inicializarBaseDeDatos() {
  try {
    await pool.query(`
   CREATE TABLE IF NOT EXISTS solicitudes_adopcion (
    id SERIAL PRIMARY KEY,
    id_mascota INTEGER NOT NULL REFERENCES mascotas(id) ON DELETE CASCADE,
    id_solicitante INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    nombre_solicitante VARCHAR(150) NOT NULL,
    correo_solicitante VARCHAR(150) NOT NULL,
    telefono_solicitante VARCHAR(20) NOT NULL,
    mensaje TEXT,
    estado VARCHAR(30) NOT NULL DEFAULT 'pendiente',
    fecha_solicitud TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
   )
  `);
  } catch (error) {
    console.error('Error al inicializar solicitudes_adopcion:', error.message);
  }
}

// TEST DE CONEXIÓN AL INICIAR
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ ERROR CRÍTICO DE CONEXIÓN A POSTGRESQL:', err.message);
  } else {
    console.log('✅ Conexión exitosa a la base de datos PostgreSQL');
  }
});

inicializarBaseDeDatos();

async function registrarUsuario(req, res, tipoCuenta, mensajeExito) {
  const { nombres, apellidos, correo, telefono, direccion_zona, password } = req.body;

  try {
    const nuevoUsuario = await pool.query(
      `INSERT INTO usuarios (nombres, apellidos, correo, telefono, tipo_cuenta, direccion_zona, password)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id, nombres, apellidos, correo, telefono, direccion_zona, tipo_cuenta`,
      [nombres, apellidos, correo, telefono, tipoCuenta, direccion_zona, password]
    );

    res.status(201).json({
      mensaje: mensajeExito,
      usuario: nuevoUsuario.rows[0],
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El correo ya está registrado' });
    }
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error al registrar en la base de datos' });
  }
}

// ==========================================
// 1. REGISTRO DE USUARIOS (ADOPTANTES)
// ==========================================
app.post('/api/register', async (req, res) => {
  const { tipo_cuenta } = req.body;

  if (tipo_cuenta && tipo_cuenta !== 'adoptante') {
    return res.status(400).json({ error: 'Este formulario es solo para usuarios adoptantes' });
  }

  return registrarUsuario(req, res, 'adoptante', 'Usuario registrado con éxito');
});

function convertirADataUrl(valor) {
  return valor || null;
}

async function crearCuentaOrganizacion(client, datos) {
  const resultado = await client.query(
    `INSERT INTO usuarios (nombres, apellidos, correo, telefono, tipo_cuenta, direccion_zona, password)
   VALUES ($1, $2, $3, $4, $5, $6, $7)
   RETURNING id, nombres, apellidos, correo, telefono, direccion_zona, tipo_cuenta`,
    [
      datos.nombres,
      datos.apellidos,
      datos.correo,
      datos.telefono,
      datos.tipo_cuenta,
      datos.direccion_zona,
      datos.password,
    ]
  );

  return resultado.rows[0];
}

async function obtenerColumnasTabla(nombreTabla) {
  const resultado = await pool.query(
    `SELECT column_name
   FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = $1`,
    [nombreTabla]
  );

  return resultado.rows.map((fila) => fila.column_name);
}

// ==========================================
// 2. REGISTRO DE REFUGIOS
// ==========================================
app.post('/api/refugios', async (req, res) => {
  const {
    nombre,
    direccion,
    telefono,
    capacidad,
    descripcion,
    imagen_url,
    nombre_organizacion,
    representante,
    correo,
    direccion_zona,
    password,
    foto_fachada,
  } = req.body;

  try {
    const columnas = await obtenerColumnasTabla('refugios');
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const cuenta = await crearCuentaOrganizacion(client, {
        nombres: nombre_organizacion || nombre,
        apellidos: representante || nombre_organizacion || nombre,
        correo,
        telefono,
        tipo_cuenta: 'refugio',
        direccion_zona: direccion_zona || direccion,
        password,
      });

      let consulta;
      let valores;

      if (columnas.includes('nombre')) {
        consulta = `INSERT INTO refugios (nombre, direccion, telefono, capacidad, descripcion, imagen_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`;
        valores = [nombre, direccion, telefono, capacidad || null, descripcion || null, convertirADataUrl(imagen_url)];
      } else {
        consulta = `INSERT INTO refugios (nombre_organizacion, representante, correo, telefono, direccion_zona, password, foto_fachada)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`;
        valores = [
          nombre_organizacion || nombre,
          representante || nombre_organizacion || nombre,
          correo,
          telefono,
          direccion_zona || direccion,
          password,
          convertirADataUrl(foto_fachada || imagen_url),
        ];
      }

      const refugio = await client.query(consulta, valores);

      await client.query('COMMIT');

      return res.status(201).json({
        mensaje: 'Refugio registrado con éxito',
        usuario: cuenta,
        refugio: refugio.rows[0],
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error al registrar refugio:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El correo ya está registrado' });
    }
    return res.status(500).json({ error: 'Error al registrar refugio en la base de datos' });
  }
});

// ==========================================
// 3. REGISTRO DE VETERINARIAS
// ==========================================
app.post('/api/veterinarias', async (req, res) => {
  const {
    nombre,
    direccion,
    telefono,
    horario,
    servicios,
    imagen_url,
    nombre_organizacion,
    representante,
    correo,
    direccion_zona,
    password,
    foto_fachada,
  } = req.body;

  try {
    const columnas = await obtenerColumnasTabla('veterinarias');
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const cuenta = await crearCuentaOrganizacion(client, {
        nombres: nombre_organizacion || nombre,
        apellidos: representante || nombre_organizacion || nombre,
        correo,
        telefono,
        tipo_cuenta: 'veterinaria',
        direccion_zona: direccion_zona || direccion,
        password,
      });

      let consulta;
      let valores;

      if (columnas.includes('nombre')) {
        consulta = `INSERT INTO veterinarias (nombre, direccion, telefono, horario, servicios, imagen_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`;
        valores = [nombre, direccion, telefono, horario || null, servicios || null, convertirADataUrl(imagen_url)];
      } else {
        consulta = `INSERT INTO veterinarias (nombre_organizacion, representante, correo, telefono, direccion_zona, password, foto_fachada)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`;
        valores = [
          nombre_organizacion || nombre,
          representante || nombre_organizacion || nombre,
          correo,
          telefono,
          direccion_zona || direccion,
          password,
          convertirADataUrl(foto_fachada || imagen_url),
        ];
      }

      const veterinaria = await client.query(consulta, valores);

      await client.query('COMMIT');

      return res.status(201).json({
        mensaje: 'Veterinaria registrada con éxito',
        usuario: cuenta,
        veterinaria: veterinaria.rows[0],
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error al registrar veterinaria:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El correo ya está registrado' });
    }
    return res.status(500).json({ error: 'Error al registrar veterinaria en la base de datos' });
  }
});

// ==========================================
// 4. INICIO DE SESIÓN
// ==========================================
app.post('/api/login', async (req, res) => {
  const { correo, password } = req.body;
  try {
    const usuario = await pool.query(
      'SELECT id, nombres, apellidos, correo, telefono, direccion_zona, tipo_cuenta FROM usuarios WHERE correo = $1 AND password = $2',
      [correo, password]
    );

    if (usuario.rows.length > 0) {
      return res.json({ mensaje: 'Login exitoso', usuario: usuario.rows[0] });
    }

    const [columnasRefugios, columnasVeterinarias] = await Promise.all([
      obtenerColumnasTabla('refugios'),
      obtenerColumnasTabla('veterinarias'),
    ]);

    if (columnasRefugios.includes('correo') && columnasRefugios.includes('password')) {
      const refugio = await pool.query(
        'SELECT * FROM refugios WHERE correo = $1 AND password = $2',
        [correo, password]
      );

      if (refugio.rows.length > 0) {
        const fila = refugio.rows[0];
        return res.json({
          mensaje: 'Login exitoso',
          usuario: {
            id: fila.id,
            nombres: fila.nombre_organizacion || fila.nombre || 'Refugio',
            apellidos: fila.representante || fila.nombre_organizacion || fila.nombre || '',
            correo: fila.correo,
            telefono: fila.telefono || '',
            direccion_zona: fila.direccion_zona || fila.direccion || '',
            tipo_cuenta: 'refugio',
          },
        });
      }
    }

    if (columnasVeterinarias.includes('correo') && columnasVeterinarias.includes('password')) {
      const veterinaria = await pool.query(
        'SELECT * FROM veterinarias WHERE correo = $1 AND password = $2',
        [correo, password]
      );

      if (veterinaria.rows.length > 0) {
        const fila = veterinaria.rows[0];
        return res.json({
          mensaje: 'Login exitoso',
          usuario: {
            id: fila.id,
            nombres: fila.nombre_organizacion || fila.nombre || 'Veterinaria',
            apellidos: fila.representante || fila.nombre_organizacion || fila.nombre || '',
            correo: fila.correo,
            telefono: fila.telefono || '',
            direccion_zona: fila.direccion_zona || fila.direccion || '',
            tipo_cuenta: 'veterinaria',
          },
        });
      }
    }

    return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error en el servidor durante el login' });
  }
});

// ==========================================
// 5. REGISTRAR MASCOTA
// ==========================================
app.post('/api/mascotas', async (req, res) => {
  const { nombre, especie, raza, edad, tamano, temperamento, ubicacion, descripcion, imagen_url, usuario_id } = req.body;
  try {
    const nuevaMascota = await pool.query(
      'INSERT INTO mascotas (nombre, especie, raza, edad, tamano, temperamento, ubicacion, descripcion, imagen_url, usuario_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *',
      [nombre, especie, raza, edad, tamano, temperamento, ubicacion, descripcion, imagen_url, usuario_id]
    );
    res.status(201).json(nuevaMascota.rows[0]);
  } catch (error) {
    console.error('Error al registrar mascota:', error);
    res.status(500).json({ error: 'Error al registrar la mascota' });
  }
});

// ==========================================
// 6. OBTENER TODAS LAS MASCOTAS (Para el Catálogo)
// ==========================================
app.get('/api/mascotas', async (req, res) => {
  const { usuario_id } = req.query;
  try {
    const listaMascotas = usuario_id
      ? await pool.query('SELECT * FROM mascotas WHERE usuario_id = $1 ORDER BY id DESC', [usuario_id])
      : await pool.query('SELECT * FROM mascotas ORDER BY id DESC');
    res.json(listaMascotas.rows);
  } catch (error) {
    console.error('Error al obtener mascotas:', error);
    res.status(500).json({ error: 'Error al obtener las mascotas' });
  }
});

// ==========================================
// 7. ELIMINAR MASCOTA
// ==========================================
app.delete('/api/mascotas/:id', async (req, res) => {
  const { id } = req.params;
  const { usuario_id } = req.query;
  try {
    const mascota = await pool.query('SELECT usuario_id FROM mascotas WHERE id = $1', [id]);
    if (mascota.rows.length === 0) {
      return res.status(404).json({ error: 'Mascota no encontrada' });
    }

    if (usuario_id && String(mascota.rows[0].usuario_id) !== String(usuario_id)) {
      return res.status(403).json({ error: 'No tienes permiso para eliminar esta mascota' });
    }

    await pool.query('DELETE FROM mascotas WHERE id = $1', [id]);
    res.json({ mensaje: 'Mascota eliminada correctamente' });
  } catch (error) {
    console.error('Error al eliminar mascota:', error);
    res.status(500).json({ error: 'Error al eliminar la mascota' });
  }
});

// ==========================================
// 8. OBTENER REFUGIOS REGISTRADOS
// ==========================================
app.get('/api/refugios', async (req, res) => {
  try {
    const refugios = await pool.query('SELECT * FROM refugios ORDER BY id DESC');
    res.json(refugios.rows);
  } catch (error) {
    console.error('Error al obtener refugios:', error);
    res.status(500).json({ error: 'Error al obtener los refugios' });
  }
});

// ==========================================
// 9. OBTENER VETERINARIAS REGISTRADAS
// ==========================================
app.get('/api/veterinarias', async (req, res) => {
  try {
    const veterinarias = await pool.query('SELECT * FROM veterinarias ORDER BY id DESC');
    res.json(veterinarias.rows);
  } catch (error) {
    console.error('Error al obtener veterinarias:', error);
    res.status(500).json({ error: 'Error al obtener las veterinarias' });
  }
});

// ==========================================
// 7F. ACTUALIZAR ESTADO DE UNA SOLICITUD
// ==========================================
app.patch('/api/solicitudes/:id/estado', async (req, res) => {
  const { id } = req.params;
  const { estado, usuario_id } = req.body;
  const ESTADOS_VALIDOS = ['pendiente', 'aceptada', 'rechazada'];

  if (!ESTADOS_VALIDOS.includes(estado)) {
    return res.status(400).json({ error: 'Estado no válido' });
  }

  try {
    // Solo el publicador de la mascota puede cambiar el estado de la solicitud
    const solicitud = await pool.query(
      `SELECT m.usuario_id FROM solicitudes_adopcion s
    INNER JOIN mascotas m ON m.id = s.id_mascota
    WHERE s.id = $1`,
      [id]
    );

    if (solicitud.rows.length === 0) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    if (usuario_id && String(solicitud.rows[0].usuario_id) !== String(usuario_id)) {
      return res.status(403).json({ error: 'No tienes permiso para actualizar esta solicitud' });
    }

    const actualizada = await pool.query(
      'UPDATE solicitudes_adopcion SET estado = $1 WHERE id = $2 RETURNING *',
      [estado, id]
    );

    res.json({ mensaje: 'Estado actualizado', solicitud: actualizada.rows[0] });
  } catch (error) {
    console.error('Error al actualizar estado de solicitud:', error);
    res.status(500).json({ error: 'Error al actualizar el estado de la solicitud' });
  }
});

// ==========================================
// INICIAR EL SERVIDOR EXPRESS
// ==========================================
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});

// ==========================================
// 7B. OBTENER MASCOTA POR ID
// ==========================================
app.get('/api/mascotas/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const mascota = await pool.query('SELECT * FROM mascotas WHERE id = $1', [id]);
    if (mascota.rows.length === 0) {
      return res.status(404).json({ error: 'Mascota no encontrada' });
    }
    res.json(mascota.rows[0]);
  } catch (error) {
    console.error('Error al obtener mascota:', error);
    res.status(500).json({ error: 'Error al obtener la mascota' });
  }
});

// ==========================================
// 7C. CREAR SOLICITUD DE ADOPCIÓN
// ==========================================
app.post('/api/solicitudes', async (req, res) => {
  const { id_mascota, id_solicitante, nombre_solicitante, correo_solicitante, telefono_solicitante, mensaje } = req.body;

  try {
    const mascota = await pool.query('SELECT id FROM mascotas WHERE id = $1', [id_mascota]);
    if (mascota.rows.length === 0) {
      return res.status(404).json({ error: 'La mascota no existe' });
    }

    const nuevaSolicitud = await pool.query(
      `INSERT INTO solicitudes_adopcion (id_mascota, id_solicitante, nombre_solicitante, correo_solicitante, telefono_solicitante, mensaje)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *`,
      [id_mascota, id_solicitante || null, nombre_solicitante, correo_solicitante, telefono_solicitante, mensaje || null]
    );

    res.status(201).json({ mensaje: 'Solicitud registrada con éxito', solicitud: nuevaSolicitud.rows[0] });
  } catch (error) {
    console.error('Error al registrar solicitud:', error);
    res.status(500).json({ error: 'Error al registrar la solicitud' });
  }
});

// ==========================================
// 7D. OBTENER SOLICITUDES POR PUBLICADOR
// ==========================================
app.get('/api/solicitudes/publicador/:usuarioId', async (req, res) => {
  const { usuarioId } = req.params;

  try {
    const solicitudes = await pool.query(
      `SELECT
      s.id,
      s.id_mascota,
      s.nombre_solicitante,
      s.correo_solicitante,
      s.telefono_solicitante,
      s.mensaje,
      s.estado,
      s.fecha_solicitud,
      m.nombre AS mascota_nombre,
      m.imagen_url
    FROM solicitudes_adopcion s
    INNER JOIN mascotas m ON m.id = s.id_mascota
    WHERE m.usuario_id = $1
    ORDER BY s.fecha_solicitud DESC`,
      [usuarioId]
    );

    res.json(solicitudes.rows);
  } catch (error) {
    console.error('Error al obtener solicitudes:', error);
    res.status(500).json({ error: 'Error al obtener las solicitudes' });
  }
});

// ==========================================
// 7E. OBTENER SOLICITUDES ENVIADAS POR UN SOLICITANTE
// ==========================================
app.get('/api/solicitudes/solicitante/:usuarioId', async (req, res) => {
  const { usuarioId } = req.params;

  try {
    const solicitudes = await pool.query(
      `SELECT
      s.id,
      s.id_mascota,
      s.mensaje,
      s.estado,
      s.fecha_solicitud,
      m.nombre AS mascota_nombre,
      m.imagen_url,
      m.especie,
      u.nombres AS publicador_nombres,
      u.apellidos AS publicador_apellidos,
      u.telefono AS publicador_telefono
    FROM solicitudes_adopcion s
    INNER JOIN mascotas m ON m.id = s.id_mascota
    LEFT JOIN usuarios u ON u.id = m.usuario_id
    WHERE s.id_solicitante = $1
    ORDER BY s.fecha_solicitud DESC`,
      [usuarioId]
    );

    res.json(solicitudes.rows);
  } catch (error) {
    console.error('Error al obtener solicitudes enviadas:', error);
    res.status(500).json({ error: 'Error al obtener las solicitudes enviadas' });
  }
});