document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('formulario-registro');
  if (!form) return;

  const alerta = document.getElementById('registro-alerta');
  const tipoSelect = document.getElementById('tipo-registro');
  const modoDescripcion = document.getElementById('registro-modo-descripcion');
  const submitButton = document.getElementById('registro-submit');
  const panelAdoptante = document.querySelector('[data-modo="adoptante"]');
  const panelOrganizacion = document.querySelector('[data-modo="organizacion"]');
  const camposRefugio = document.getElementById('campos-refugio');
  const camposVeterinaria = document.getElementById('campos-veterinaria');

  const configuracion = {
    adoptante: {
      descripcion: 'Crea tu cuenta personal para adoptar y publicar mascotas.',
      endpoint: 'http://localhost:3000/api/register',
      boton: 'Registrarme como adoptante',
      redireccion: '../../index.html',
    },
    refugio: {
      descripcion: 'Registra tu refugio con nombre, dirección, teléfono, capacidad, descripción y foto de fachada.',
      endpoint: 'http://localhost:3000/api/refugios',
      boton: 'Registrar refugio',
      redireccion: 'refugios.html',
    },
    veterinaria: {
      descripcion: 'Registra tu veterinaria con nombre, dirección, teléfono, horario, servicios y foto de fachada.',
      endpoint: 'http://localhost:3000/api/veterinarias',
      boton: 'Registrar veterinaria',
      redireccion: 'veterinarias.html',
    },
  };

  const LIMITE_IMAGEN_BYTES = 2 * 1024 * 1024;

  const campo = (id) => document.getElementById(id);

  function mostrarError(input, error, mensaje) {
    if (!input || !error) return;
    input.setAttribute('aria-invalid', mensaje ? 'true' : 'false');
    error.textContent = mensaje;
    error.hidden = !mensaje;
    input.classList.toggle('border-red-500', !!mensaje);
    input.classList.toggle('bg-red-50', !!mensaje);
  }

  function limpiarErrores(ids) {
    ids.forEach(({ input, error }) => mostrarError(input, error, ''));
  }

  function convertirABase64(archivo) {
    return new Promise((resolve, reject) => {
      if (archivo.size > LIMITE_IMAGEN_BYTES) {
        reject(new Error('La imagen supera el tamaño máximo permitido (2 MB).'));
        return;
      }

      const lector = new FileReader();
      lector.onload = () => resolve(lector.result);
      lector.onerror = () => reject(new Error('No se pudo leer el archivo.'));
      lector.readAsDataURL(archivo);
    });
  }

  function obtenerModo() {
    const valor = tipoSelect.value;
    return valor === 'refugio' || valor === 'veterinaria' ? valor : 'adoptante';
  }

  function actualizarVisibilidad() {
    const modo = obtenerModo();
    const data = configuracion[modo];

    panelAdoptante.classList.toggle('hidden', modo !== 'adoptante');
    panelOrganizacion.classList.toggle('hidden', modo === 'adoptante');
    camposRefugio.classList.toggle('hidden', modo !== 'refugio');
    camposVeterinaria.classList.toggle('hidden', modo !== 'veterinaria');

    modoDescripcion.textContent = data.descripcion;
    submitButton.textContent = data.boton;
    form.dataset.endpoint = data.endpoint;
    form.dataset.redireccion = data.redireccion;

    if (alerta) {
      alerta.hidden = true;
      alerta.textContent = '';
      alerta.className = 'mt-4';
    }

    limpiarErrores([
      { input: campo('nombres-registro'), error: campo('error-nombres-registro') },
      { input: campo('apellidos-registro'), error: campo('error-apellidos-registro') },
      { input: campo('correo-registro'), error: campo('error-correo-registro') },
      { input: campo('telefono-registro'), error: campo('error-telefono-registro') },
      { input: campo('direccion-registro'), error: campo('error-direccion-registro') },
      { input: campo('contrasena-registro'), error: campo('error-contrasena-registro') },
      { input: campo('confirmar-contrasena-registro'), error: campo('error-confirmar-contrasena-registro') },
      { input: campo('organizacion-registro'), error: campo('error-organizacion-registro') },
      { input: campo('direccion-organizacion-registro'), error: campo('error-direccion-organizacion-registro') },
      { input: campo('correo-organizacion-registro'), error: campo('error-correo-organizacion-registro') },
      { input: campo('telefono-organizacion-registro'), error: campo('error-telefono-organizacion-registro') },
      { input: campo('contrasena-organizacion-registro'), error: campo('error-contrasena-organizacion-registro') },
      { input: campo('capacidad-registro'), error: campo('error-capacidad-registro') },
      { input: campo('descripcion-registro'), error: campo('error-descripcion-registro') },
      { input: campo('horario-registro'), error: campo('error-horario-registro') },
      { input: campo('servicios-registro'), error: campo('error-servicios-registro') },
    ]);
  }

  function validarAdoptante() {
    const validaciones = [
      { input: campo('nombres-registro'), error: campo('error-nombres-registro'), mensaje: 'Escribe tus nombres completos.', valido: (v) => v.trim().length >= 2 },
      { input: campo('apellidos-registro'), error: campo('error-apellidos-registro'), mensaje: 'Escribe tus apellidos completos.', valido: (v) => v.trim().length >= 2 },
      { input: campo('correo-registro'), error: campo('error-correo-registro'), mensaje: 'Ingresa un correo válido.', valido: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) },
      { input: campo('telefono-registro'), error: campo('error-telefono-registro'), mensaje: 'Ingresa un teléfono válido.', valido: (v) => /^\+?[0-9\s()-]{7,}$/.test(v.trim()) },
      { input: campo('direccion-registro'), error: campo('error-direccion-registro'), mensaje: 'Ingresa tu dirección o zona.', valido: (v) => v.trim().length >= 4 },
      { input: campo('contrasena-registro'), error: campo('error-contrasena-registro'), mensaje: 'La contraseña debe tener al menos 8 caracteres.', valido: (v) => v.length >= 8 },
      { input: campo('confirmar-contrasena-registro'), error: campo('error-confirmar-contrasena-registro'), mensaje: 'Las contraseñas no coinciden.', valido: (v) => v === campo('contrasena-registro').value },
    ];

    let todoBien = true;
    validaciones.forEach((item) => {
      const mensaje = item.valido(item.input.value) ? '' : item.mensaje;
      mostrarError(item.input, item.error, mensaje);
      if (mensaje) todoBien = false;
    });

    return todoBien;
  }

  function validarOrganizacion(modo) {
    const base = [
      { input: campo('organizacion-registro'), error: campo('error-organizacion-registro'), mensaje: 'Escribe el nombre de la organización.', valido: (v) => v.trim().length >= 3 },
      { input: campo('direccion-organizacion-registro'), error: campo('error-direccion-organizacion-registro'), mensaje: 'Ingresa la dirección.', valido: (v) => v.trim().length >= 4 },
      { input: campo('correo-organizacion-registro'), error: campo('error-correo-organizacion-registro'), mensaje: 'Ingresa un correo válido.', valido: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) },
      { input: campo('telefono-organizacion-registro'), error: campo('error-telefono-organizacion-registro'), mensaje: 'Ingresa un teléfono válido.', valido: (v) => /^\+?[0-9\s()-]{7,}$/.test(v.trim()) },
      { input: campo('contrasena-organizacion-registro'), error: campo('error-contrasena-organizacion-registro'), mensaje: 'La contraseña debe tener al menos 8 caracteres.', valido: (v) => v.length >= 8 },
    ];

    if (modo === 'refugio') {
      base.push(
        { input: campo('capacidad-registro'), error: campo('error-capacidad-registro'), mensaje: 'Ingresa una capacidad válida.', valido: (v) => Number(v) > 0 },
        { input: campo('descripcion-registro'), error: campo('error-descripcion-registro'), mensaje: 'Escribe una descripción más completa.', valido: (v) => v.trim().length >= 10 },
      );
    }

    if (modo === 'veterinaria') {
      base.push(
        { input: campo('horario-registro'), error: campo('error-horario-registro'), mensaje: 'Ingresa el horario de atención.', valido: (v) => v.trim().length >= 3 },
        { input: campo('servicios-registro'), error: campo('error-servicios-registro'), mensaje: 'Indica los servicios principales.', valido: (v) => v.trim().length >= 5 },
      );
    }

    let todoBien = true;
    base.forEach((item) => {
      const mensaje = item.valido(item.input.value) ? '' : item.mensaje;
      mostrarError(item.input, item.error, mensaje);
      if (mensaje) todoBien = false;
    });

    return todoBien;
  }

  const tipoParam = new URLSearchParams(window.location.search).get('rol');
  if (tipoParam === 'refugio' || tipoParam === 'veterinaria') {
    tipoSelect.value = tipoParam;
  }

  tipoSelect.addEventListener('change', actualizarVisibilidad);
  actualizarVisibilidad();

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const modo = obtenerModo();
    const esValido = modo === 'adoptante' ? validarAdoptante() : validarOrganizacion(modo);
    if (!esValido) {
      if (alerta) {
        alerta.textContent = 'Revisa los campos marcados antes de continuar.';
        alerta.className = 'mt-4 text-sm text-red-600 font-semibold text-center block';
        alerta.hidden = false;
      }
      return;
    }

    const payload = modo === 'adoptante'
      ? {
          nombres: campo('nombres-registro').value.trim(),
          apellidos: campo('apellidos-registro').value.trim(),
          correo: campo('correo-registro').value.trim(),
          telefono: campo('telefono-registro').value.trim(),
          tipo_cuenta: 'adoptante',
          direccion_zona: campo('direccion-registro').value.trim(),
          password: campo('contrasena-registro').value,
        }
      : {
          nombre: campo('organizacion-registro').value.trim(),
          direccion: campo('direccion-organizacion-registro').value.trim(),
          correo: campo('correo-organizacion-registro').value.trim(),
          telefono: campo('telefono-organizacion-registro').value.trim(),
          password: campo('contrasena-organizacion-registro').value,
          imagen_url: null,
          ...(modo === 'refugio'
            ? {
                capacidad: Number(campo('capacidad-registro').value),
                descripcion: campo('descripcion-registro').value.trim(),
              }
            : {
                horario: campo('horario-registro').value.trim(),
                servicios: campo('servicios-registro').value.trim(),
              }),
        };

    if (modo !== 'adoptante') {
      const fotoInput = campo('foto-fachada-registro');
      if (fotoInput && fotoInput.files && fotoInput.files[0]) {
        try {
          payload.imagen_url = await convertirABase64(fotoInput.files[0]);
        } catch (error) {
          if (alerta) {
            alerta.textContent = error.message || 'No se pudo procesar la foto de fachada.';
            alerta.className = 'mt-4 text-sm text-red-600 font-semibold text-center block';
            alerta.hidden = false;
          }
          return;
        }
      }
    }

    try {
      if (alerta) {
        alerta.textContent = 'Guardando datos en la base de datos...';
        alerta.className = 'mt-4 text-sm text-orange-600 font-semibold text-center block';
        alerta.hidden = false;
      }

      const respuesta = await fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'No se pudo completar el registro.');
      }

      if (modo === 'adoptante' && resultado.usuario) {
        localStorage.setItem('petadopt_usuario', JSON.stringify(resultado.usuario));
      }

      if (alerta) {
        alerta.textContent = resultado.mensaje || 'Registro completado con éxito.';
        alerta.className = 'mt-4 text-sm text-green-600 font-semibold text-center block';
        alerta.hidden = false;
      }

      form.reset();
      if (tipoParam === 'refugio' || tipoParam === 'veterinaria') {
        tipoSelect.value = tipoParam;
      }
      actualizarVisibilidad();

      setTimeout(() => {
        window.location.href = form.dataset.redireccion || '../../index.html';
      }, 1400);
    } catch (error) {
      if (alerta) {
        alerta.textContent = error.message || 'Error al registrar. Intenta de nuevo.';
        alerta.className = 'mt-4 text-sm text-red-600 font-semibold text-center block';
        alerta.hidden = false;
      }
    }
  });
});
