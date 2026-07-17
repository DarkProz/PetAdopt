/**
 * publicar.js — PetAdopt
 * Valida los datos y guarda la publicación directamente en PostgreSQL mediante Express.
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-publicar-mascota');
  if (!form) return;

  // Conservamos tus reglas de validación idénticas
  const reglasValidacion = [
    { id: 'nombre-mascota',      validar: (v) => v.trim().length >= 2  ? '' : 'Escribe el nombre de la mascota.' },
    { id: 'tipo-mascota',        validar: (v) => v                      ? '' : 'Selecciona el tipo de mascota.' },
    { id: 'edad-mascota',        validar: (v) => v.trim().length >= 1  ? '' : 'Indica la edad aproximada.' },
    { id: 'tamano-mascota',      validar: (v) => v                      ? '' : 'Selecciona el tamaño.' },
    { id: 'temperamento-mascota',validar: (v) => v                      ? '' : 'Selecciona el temperamento.' },
    { id: 'historia-mascota',    validar: (v) => v.trim().length >= 20 ? '' : 'Escribe al menos 20 caracteres.' },
    { id: 'ubicacion-mascota',   validar: (v) => v.trim().length >= 3  ? '' : 'Indica la ubicación.' },
  ];

  function marcarError(input, mensaje) {
    input.classList.add('border-red-400');
    let span = input.parentElement.querySelector('.error-pub');
    if (!span) {
      span = document.createElement('span');
      span.className = 'error-pub text-xs text-red-600 mt-1 block';
      input.insertAdjacentElement('afterend', span);
    }
    span.textContent = mensaje;
  }

  function limpiarError(input) {
    input.classList.remove('border-red-400');
    const span = input.parentElement.querySelector('.error-pub');
    if (span) span.textContent = '';
  }

  function mostrarToast(mensaje, tipo = 'exito') {
    let toast = document.getElementById('pub-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'pub-toast';
      document.body.appendChild(toast);
    }
    const color = tipo === 'exito' ? 'background:#16a34a' : 'background:#dc2626';
    toast.setAttribute('style', `position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:9999;${color};color:#fff;padding:12px 24px;border-radius:12px;font-size:14px;font-weight:500;box-shadow:0 4px 12px rgba(0,0,0,0.15);transition: opacity 0.3s; opacity: 1;`);
    toast.textContent = mensaje;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.opacity = '0'; }, 3000);
  }

  // Convierte un archivo de imagen a una cadena Base64 (data URL) lista para
  // guardarse directamente en la columna imagen_url (tipo TEXT) de PostgreSQL.
  const LIMITE_IMAGEN_BYTES = 2 * 1024 * 1024; // 2 MB

  function convertirABase64(archivo) {
    return new Promise((resolve, reject) => {
      if (archivo.size > LIMITE_IMAGEN_BYTES) {
        reject(new Error('La imagen supera el tamaño máximo permitido (2 MB).'));
        return;
      }
      const lector = new FileReader();
      lector.onload = () => resolve(lector.result); // ej: "data:image/png;base64,AAAA..."
      lector.onerror = () => reject(new Error('No se pudo leer el archivo.'));
      lector.readAsDataURL(archivo);
    });
  }

  reglasValidacion.forEach(({ id, validar }) => {
    const el = document.getElementById(id);
    if (!el) return;
    const evento = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evento, () => {
      const msg = validar(el.value);
      msg ? marcarError(el, msg) : limpiarError(el);
    });
  });

  // Escuchamos el envío de forma asíncrona (async)
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();

    let valido = true;
    let primerError = null;

    reglasValidacion.forEach(({ id, validar }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const msg = validar(el.value);
      if (msg) {
        marcarError(el, msg);
        if (!primerError) primerError = el;
        valido = false;
      } else {
        limpiarError(el);
      }
    });

    if (!valido) {
      primerError?.focus();
      mostrarToast('Revisa los campos marcados.', 'error');
      return;
    }

    // 1. Recuperar el usuario logueado en la pantalla anterior
    const usuario = JSON.parse(localStorage.getItem('petadopt_usuario') || 'null');

    if (!usuario || !usuario.id) {
      mostrarToast('Debes iniciar sesión para publicar una mascota.', 'error');
      return;
    }

    // 2. Convertir la imagen a Base64 para guardarla directamente en PostgreSQL
    const inputFoto = document.getElementById('foto-mascota');
    let imagen_url = 'https://placehold.co/400x300?text=' + encodeURIComponent(
      document.getElementById('nombre-mascota').value.trim() || 'Mascota'
    ); // Imagen de relleno si no suben foto

    if (inputFoto && inputFoto.files && inputFoto.files[0]) {
      try {
        imagen_url = await convertirABase64(inputFoto.files[0]);
      } catch (error) {
        console.error('Error al convertir la imagen a Base64:', error);
        mostrarToast('No se pudo procesar la imagen. Intenta con otra foto.', 'error');
        return;
      }
    }

    // 3. Empaquetar los datos traduciendo los nombres para server.js
    const nuevaMascota = {
      nombre:        document.getElementById('nombre-mascota').value.trim(),
      especie:       document.getElementById('tipo-mascota').value, // Sincroniza con 'especie'
      raza:          'Mestizo', // Tu base de datos pide 'raza', enviamos un valor por defecto
      edad:          document.getElementById('edad-mascota').value.trim(),
      tamano:        document.getElementById('tamano-mascota').value,
      temperamento:  document.getElementById('temperamento-mascota').value,
      ubicacion:     document.getElementById('ubicacion-mascota').value.trim(),
      descripcion:   document.getElementById('historia-mascota').value.trim(), // Sincroniza con 'descripcion'
      imagen_url:    imagen_url,
      usuario_id:    usuario.id // Sincroniza con 'usuario_id' (Clave foránea de PostgreSQL)
    };

    try {
      // 4. Enviar datos al endpoint /api/mascotas en el puerto 3000
      const respuesta = await fetch('http://localhost:3000/api/mascotas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(nuevaMascota)
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        mostrarToast(datos.error || 'Error al guardar la mascota en el servidor.', 'error');
        return;
      }

      // Éxito: Limpieza del formulario y alertas de éxito
      mostrarToast('¡Mascota publicada con éxito en la base de datos!');
      form.reset();

      // Resetear elementos visuales de la vista previa HTML si existen
      const previewNombre = document.getElementById('preview-nombre');
      if (previewNombre) previewNombre.textContent = 'Nombre de la mascota';
      
      const placeholder = document.getElementById('preview-placeholder');
      if (placeholder) placeholder.style.display = 'flex';
      
      const imgPreview = document.getElementById('preview-image');
      if (imgPreview) imgPreview.style.display = 'none';

    } catch (error) {
      console.error('Error al conectar con el backend:', error);
      mostrarToast('No hay comunicación con el backend. Verifica que esté corriendo.', 'error');
    }
  });
});