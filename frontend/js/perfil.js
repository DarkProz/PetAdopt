/**
 * perfil.js — PetAdopt
 * Dashboard del usuario: sus datos, sus mascotas publicadas, y sus
 * solicitudes de adopción (las que envía y, si publicó mascotas, las que recibe).
 * Todo se lee directamente de PostgreSQL a través de la API REST.
 */

const API = 'http://localhost:3000';

const ETIQUETAS_ROL = { adoptante: 'Adoptante', refugio: 'Refugio', veterinaria: 'Veterinaria' };
const ETIQUETAS_ESTADO = {
  pendiente: { texto: 'Pendiente', clase: 'bg-yellow-100 text-yellow-700' },
  aceptada: { texto: 'Aceptada', clase: 'bg-green-100 text-green-700' },
  rechazada: { texto: 'Rechazada', clase: 'bg-red-100 text-red-700' },
};

function formatearFecha(iso) {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

function badgeEstado(estado) {
  const info = ETIQUETAS_ESTADO[estado] || { texto: estado || 'Pendiente', clase: 'bg-gray-100 text-gray-600' };
  return `<span class="rounded-full px-2 py-0.5 text-xs font-semibold ${info.clase}">${info.texto}</span>`;
}

document.addEventListener('DOMContentLoaded', async () => {
  const usuario = window.PetAdopt?.Sesion?.obtener();

  // Sin sesión activa: no hay nada que mostrar en el dashboard
  if (!usuario || !usuario.id) {
    window.location.href = 'login.html';
    return;
  }

  /* ── 1. Datos del usuario en el encabezado ── */
  document.getElementById('perfil-titulo').textContent = `${usuario.nombres || ''}`.trim() || 'Tu perfil';
  document.getElementById('perfil-nombre').textContent = `${usuario.nombres || ''} ${usuario.apellidos || ''}`.trim() || '—';
  document.getElementById('perfil-correo').textContent = usuario.correo || '—';
  document.getElementById('perfil-telefono').textContent = usuario.telefono || '—';
  document.getElementById('perfil-direccion').textContent = usuario.direccion_zona || '—';
  document.getElementById('perfil-rol').textContent = ETIQUETAS_ROL[usuario.tipo_cuenta] || 'Cuenta';
  document.getElementById('perfil-avatar').querySelector('span').textContent = (usuario.nombres || 'P').trim().charAt(0).toUpperCase();

  const btnCerrar = document.getElementById('btn-cerrar-sesion');
  if (btnCerrar) {
    btnCerrar.addEventListener('click', () => {
      window.PetAdopt.Sesion.cerrar();
      window.location.href = '../../index.html';
    });
  }

  /* ── 2. Mascotas publicadas por el usuario ── */
  const grid = document.getElementById('perfil-publicaciones-grid');
  const vacioPublicaciones = document.getElementById('perfil-publicaciones-vacio');
  const countPublicaciones = document.getElementById('perfil-publicaciones-count');
  const alertaPublicaciones = document.getElementById('perfil-publicaciones-alerta');

  function mostrarAlertaPublicaciones(mensaje, tipo = 'error') {
    alertaPublicaciones.textContent = mensaje;
    alertaPublicaciones.className = `mt-4 rounded-2xl border px-4 py-3 text-sm ${tipo === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-700'}`;
    alertaPublicaciones.classList.remove('hidden');
  }

  async function cargarPublicaciones() {
    try {
      const respuesta = await fetch(`${API}/api/mascotas?usuario_id=${usuario.id}`);
      if (!respuesta.ok) throw new Error('No se pudo conectar con el servidor.');
      const mascotas = await respuesta.json();

      countPublicaciones.textContent = mascotas.length;
      grid.innerHTML = '';

      if (!mascotas.length) {
        vacioPublicaciones.classList.remove('hidden');
        return;
      }
      vacioPublicaciones.classList.add('hidden');

      mascotas.forEach((m) => {
        const card = document.createElement('article');
        card.className = 'flex gap-3 rounded-2xl border border-gray-200 p-3';
        card.innerHTML = `
          <img src="${m.imagen_url || `https://placehold.co/120x120?text=${encodeURIComponent(m.nombre)}`}" alt="${m.nombre}"
               class="h-16 w-16 rounded-xl object-cover bg-gray-100 flex-shrink-0"
               onerror="this.onerror=null; this.src='https://placehold.co/120x120?text=${encodeURIComponent(m.nombre)}';" />
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-gray-800 truncate">${m.nombre}</p>
            <p class="text-xs text-gray-500">${m.especie || ''} ${m.tamano ? '• ' + m.tamano : ''}</p>
          </div>
          <button class="btn-eliminar-mascota self-start text-xs font-semibold text-red-600 hover:underline" data-id="${m.id}">Eliminar</button>`;
        grid.appendChild(card);
      });

      grid.querySelectorAll('.btn-eliminar-mascota').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('¿Seguro que quieres eliminar esta publicación?')) return;
          try {
            const respuesta = await fetch(`${API}/api/mascotas/${btn.dataset.id}?usuario_id=${usuario.id}`, { method: 'DELETE' });
            const datos = await respuesta.json();
            if (!respuesta.ok) throw new Error(datos.error || 'No se pudo eliminar la mascota.');
            mostrarAlertaPublicaciones('Publicación eliminada correctamente.', 'exito');
            cargarPublicaciones();
          } catch (error) {
            mostrarAlertaPublicaciones(error.message || 'No se pudo eliminar la mascota.');
          }
        });
      });
    } catch (error) {
      grid.innerHTML = '';
      mostrarAlertaPublicaciones('No se pudo conectar con el servidor. Verifica que el backend esté corriendo.');
    }
  }

  /* ── 3. Solicitudes recibidas (mascotas que el usuario publicó) ── */
  const listaRecibidas = document.getElementById('perfil-solicitudes-lista');
  const vacioRecibidas = document.getElementById('perfil-solicitudes-vacio');
  const countRecibidas = document.getElementById('perfil-solicitudes-count');

  async function cargarSolicitudesRecibidas() {
    try {
      const respuesta = await fetch(`${API}/api/solicitudes/publicador/${usuario.id}`);
      if (!respuesta.ok) throw new Error('Servidor offline');
      const solicitudes = await respuesta.json();

      countRecibidas.textContent = solicitudes.length;
      listaRecibidas.innerHTML = '';

      if (!solicitudes.length) {
        vacioRecibidas.classList.remove('hidden');
        return;
      }
      vacioRecibidas.classList.add('hidden');

      solicitudes.forEach((s) => {
        const item = document.createElement('article');
        item.className = 'rounded-2xl border border-gray-200 p-4';
        item.innerHTML = `
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="font-semibold text-gray-800">${s.nombre_solicitante}</p>
              <p class="text-xs text-gray-500">Quiere adoptar a <span class="font-medium">${s.mascota_nombre}</span></p>
            </div>
            ${badgeEstado(s.estado)}
          </div>
          ${s.mensaje ? `<p class="mt-2 text-sm text-gray-600 leading-relaxed">"${s.mensaje}"</p>` : ''}
          <ul class="mt-3 text-xs text-gray-500 space-y-1">
            <li>📞 <a href="tel:${s.telefono_solicitante}" class="text-[#EA7C2E] hover:underline">${s.telefono_solicitante}</a></li>
            <li>✉️ <a href="mailto:${s.correo_solicitante}" class="text-[#EA7C2E] hover:underline">${s.correo_solicitante}</a></li>
            <li>🗓️ ${formatearFecha(s.fecha_solicitud)}</li>
          </ul>
          ${s.estado === 'pendiente' ? `
          <div class="mt-3 flex gap-2">
            <button class="btn-estado flex-1 rounded-xl bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700" data-id="${s.id}" data-estado="aceptada">Aceptar</button>
            <button class="btn-estado flex-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700" data-id="${s.id}" data-estado="rechazada">Rechazar</button>
          </div>` : ''}`;
        listaRecibidas.appendChild(item);
      });

      listaRecibidas.querySelectorAll('.btn-estado').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const respuesta = await fetch(`${API}/api/solicitudes/${btn.dataset.id}/estado`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ estado: btn.dataset.estado, usuario_id: usuario.id }),
            });
            if (!respuesta.ok) throw new Error('No se pudo actualizar la solicitud.');
            cargarSolicitudesRecibidas();
          } catch (error) {
            alert(error.message || 'No se pudo actualizar la solicitud.');
          }
        });
      });
    } catch (error) {
      listaRecibidas.innerHTML = '<p class="text-sm text-gray-500 text-center py-6">No se pudo conectar con el servidor.</p>';
    }
  }

  /* ── 4. Solicitudes enviadas por el usuario (como adoptante) ── */
  const listaEnviadas = document.getElementById('perfil-enviadas-lista');
  const vacioEnviadas = document.getElementById('perfil-enviadas-vacio');
  const countEnviadas = document.getElementById('perfil-enviadas-count');

  async function cargarSolicitudesEnviadas() {
    try {
      const respuesta = await fetch(`${API}/api/solicitudes/solicitante/${usuario.id}`);
      if (!respuesta.ok) throw new Error('Servidor offline');
      const solicitudes = await respuesta.json();

      countEnviadas.textContent = solicitudes.length;
      listaEnviadas.innerHTML = '';

      if (!solicitudes.length) {
        vacioEnviadas.classList.remove('hidden');
        return;
      }
      vacioEnviadas.classList.add('hidden');

      solicitudes.forEach((s) => {
        const contacto = `${s.publicador_nombres || ''} ${s.publicador_apellidos || ''}`.trim();
        const item = document.createElement('article');
        item.className = 'flex gap-3 rounded-2xl border border-gray-200 p-4';
        item.innerHTML = `
          <img src="${s.imagen_url || `https://placehold.co/80x80?text=${encodeURIComponent(s.mascota_nombre)}`}" alt="${s.mascota_nombre}"
               class="h-14 w-14 rounded-xl object-cover bg-gray-100 flex-shrink-0"
               onerror="this.onerror=null; this.src='https://placehold.co/80x80?text=${encodeURIComponent(s.mascota_nombre)}';" />
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <p class="font-semibold text-gray-800">${s.mascota_nombre}</p>
              ${badgeEstado(s.estado)}
            </div>
            ${contacto ? `<p class="text-xs text-gray-500 mt-0.5">Publicado por ${contacto}${s.publicador_telefono ? ' · ' + s.publicador_telefono : ''}</p>` : ''}
            <p class="text-xs text-gray-400 mt-1">Enviada el ${formatearFecha(s.fecha_solicitud)}</p>
          </div>`;
        listaEnviadas.appendChild(item);
      });
    } catch (error) {
      listaEnviadas.innerHTML = '<p class="text-sm text-gray-500 text-center py-6">No se pudo conectar con el servidor.</p>';
    }
  }

  cargarPublicaciones();
  cargarSolicitudesRecibidas();
  cargarSolicitudesEnviadas();
});