/**
 * catalogo.js — PetAdopt
 * El catálogo se alimenta exclusivamente de la base de datos vía la API REST.
 */
const ETIQUETAS_TIPO = { perro: 'Perro', gato: 'Gato', ave: 'Ave', otro: 'Otro' };
const ETIQUETAS_TAM = { pequeño: 'Pequeño', mediano: 'Mediano', grande: 'Grande' };
const ETIQUETAS_TEMP = { jugueton: 'Juguetón', tranquilo: 'Tranquilo', protector: 'Protector' };

let todasLasMascotas = [];

document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.querySelector('.catalogo-mascotas .grid');
  const formFiltro = document.querySelector('.catalogo-filtros form');
  if (!grid) return;

  /* ── Obtener datos únicamente desde la API Rest / PostgreSQL ── */
  async function obtenerTodas() {
    try {
      const respuesta = await fetch('http://localhost:3000/api/mascotas');
      if (!respuesta.ok) throw new Error('Servidor offline');
      const desdeBD = await respuesta.json();

      todasLasMascotas = desdeBD.map(m => ({
        id: Number(m.id),
        nombre: m.nombre || 'Sin nombre',
        tipo: m.especie || 'perro',
        tamano: m.tamano || 'mediano',
        temperamento: m.temperamento || 'jugueton',
        edad: m.edad || '',
        ubicacion: m.ubicacion || '',
        imagen: m.imagen_url || `https://placehold.co/400x300?text=${encodeURIComponent(m.nombre || 'Mascota')}`,
        descripcion: m.descripcion || 'Sin descripción disponible.'
      }));
    } catch (error) {
      console.warn('Conexión fallida con server.js:', error.message);
      grid.innerHTML = '<p class="col-span-full text-center text-gray-500 py-12">No se pudo conectar con el servidor. Verifica que el backend esté corriendo.</p>';
      todasLasMascotas = [];
    }
    return todasLasMascotas;
  }
  /* ── Estructuración Correcta de la Tarjeta del Catálogo ── */
  function renderizar(lista) {
    grid.innerHTML = '';
    if (!lista.length) {
      grid.innerHTML = '<p class="col-span-full text-center text-gray-500 py-12">No hay mascotas con esos filtros. ¡Prueba otra combinación!</p>';
      return;
    }

    lista.forEach((m) => {
      const card = document.createElement('article');
      card.className = 'bg-white rounded-xl shadow-md overflow-hidden transition-transform duration-200 hover:-translate-y-1';

      card.innerHTML = `
  <img
  class="w-full h-56 object-cover bg-gray-100"
  src="${m.imagen}"
  alt="${m.nombre}"
  loading="lazy"
  onerror="this.onerror=null; this.src='https://placehold.co/400x300?text=${encodeURIComponent(m.nombre)}';"
  />
  <div class="p-4 m-2">
  <div class="flex items-center gap-2 mb-1">
  <h3 class="text-lg font-bold text-gray-800">${m.nombre}</h3>
  </div>
  <p class="text-sm text-gray-600">
  ${ETIQUETAS_TIPO[m.tipo] || m.tipo} &bull;
  ${ETIQUETAS_TAM[m.tamano] || m.tamano} &bull;
  ${ETIQUETAS_TEMP[m.temperamento] || m.temperamento}
  </p>
  <p class="text-xs text-gray-500 mt-2 line-clamp-2 leading-relaxed">${m.descripcion}</p>
  ${(m.edad || m.ubicacion) ? `<p class="text-xs text-gray-400 mt-1">${[m.edad ? `${m.edad} años` : '', m.ubicacion || ''].filter(Boolean).join(' &bull; ')}</p>` : ''}
  <div class="mt-4 flex justify-center">
  <button
  class="btn-adoptar rounded-lg bg-[#EA7C2E] px-4 py-2 w-full text-white font-semibold hover:bg-orange-600 transition-colors"
  data-id="${m.id}"
  >
  Adoptar
  </button>
  </div>
  </div>`;
      grid.appendChild(card);
    });

    grid.querySelectorAll('.btn-adoptar').forEach((btn) => {
      btn.addEventListener('click', () => abrirModal(btn.dataset.id));
    });
  }

  /* ── Filtrado Dinámico de Listas ── */
  function filtrar() {
    if (!formFiltro) return todasLasMascotas;
    const tipo = formFiltro.querySelector('[name="tipo"]')?.value || '';
    const tam = formFiltro.querySelector('[name="tamano"]')?.value || '';
    const temp = formFiltro.querySelector('[name="temperamento"]')?.value || '';

    return todasLasMascotas.filter((m) => {
      const okTipo = !tipo || tipo === 'todos' || m.tipo === tipo;
      const okTam = !tam || tam === 'todos' || m.tamano === tam;
      const okTemp = !temp || temp === 'todos' || m.temperamento === temp;
      return okTipo && okTam && okTemp;
    });
  }

  /* ── Ventana Emergente Modal Asíncrona ── */
  function crearModal() {
    if (document.getElementById('modal-adopcion')) return;
    const overlay = document.createElement('div');
    overlay.id = 'modal-adopcion';
    overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 hidden';
    overlay.innerHTML = `
  <div role="dialog" aria-modal="true" aria-labelledby="modal-titulo" class="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
  <button id="modal-cerrar" aria-label="Cerrar" class="absolute right-4 top-4 text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
  <h2 id="modal-titulo" class="text-xl font-bold text-gray-800 mb-1">Solicitar adopción de <span id="modal-nombre"></span></h2>
  <p class="text-sm text-gray-500 mb-5">Enviaremos tu solicitud con los datos de tu cuenta.</p>
  <div id="modal-alerta" class="hidden bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl text-xs mb-3"></div>
  <form id="form-adopcion" novalidate class="space-y-3">
  <div class="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700 space-y-1">
  <p class="flex justify-between"><span class="text-gray-500">Nombre</span> <span id="adop-resumen-nombre" class="font-medium"></span></p>
  <p class="flex justify-between"><span class="text-gray-500">Correo</span> <span id="adop-resumen-correo" class="font-medium"></span></p>
  <p class="flex justify-between"><span class="text-gray-500">Teléfono</span> <span id="adop-resumen-telefono" class="font-medium"></span></p>
  <button type="button" id="adop-editar-datos" class="text-xs font-semibold text-[#EA7C2E] hover:underline pt-1">¿Usar otros datos para esta solicitud?</button>
  </div>
  <div id="adop-datos-editables" class="hidden space-y-3">
  <div>
  <label class="block text-sm font-medium text-gray-700" for="adop-nombre">Nombre completo *</label>
  <input id="adop-nombre" type="text" placeholder="Tu nombre" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200" />
  </div>
  <div>
  <label class="block text-sm font-medium text-gray-700" for="adop-correo">Correo electrónico *</label>
  <input id="adop-correo" type="email" placeholder="correo@ejemplo.com" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200" />
  </div>
  <div>
  <label class="block text-sm font-medium text-gray-700" for="adop-telefono">Teléfono *</label>
  <input id="adop-telefono" type="tel" placeholder="Ej. 987654321" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200" />
  </div>
  </div>
  <div>
  <label class="block text-sm font-medium text-gray-700" for="adop-mensaje">Mensaje</label>
  <textarea id="adop-mensaje" rows="3" placeholder="Cuéntanos por qué quieres adoptar" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"></textarea>
  </div>
  <div class="flex gap-3 justify-end pt-2">
  <button id="modal-cancelar" type="button" class="rounded-xl border border-gray-200 px-4 py-2 text-sm">Cancelar</button>
  <button type="submit" class="rounded-xl bg-[#EA7C2E] px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-orange-600">Enviar Solicitud</button>
  </div>
  </form>
  <div id="modal-exito" class="hidden text-center py-4">
  <div class="text-4xl mb-3">🐾</div>
  <h3 class="text-lg font-bold text-gray-800">¡Solicitud enviada!</h3>
  <p class="text-sm text-gray-500 mt-2">Nos comunicaremos contigo en las próximas 24 h.</p>
  <button id="modal-ok" class="mt-4 rounded-xl bg-[#EA7C2E] px-6 py-2 text-sm font-semibold text-white hover:bg-orange-600">¡Genial!</button>
  </div>
  </div>`;

    document.body.appendChild(overlay);
    const cerrar = () => { overlay.classList.add('hidden'); };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) cerrar(); });
    document.getElementById('modal-cerrar').addEventListener('click', cerrar);
    document.getElementById('modal-cancelar').addEventListener('click', cerrar);
    document.getElementById('modal-ok').addEventListener('click', cerrar);

    document.getElementById('form-adopcion').addEventListener('submit', (e) => {
      e.preventDefault();
    });

    document.getElementById('adop-editar-datos').addEventListener('click', () => {
      document.getElementById('adop-datos-editables').classList.toggle('hidden');
    });
  }

  function abrirModal(id) {
    const mascota = todasLasMascotas.find((m) => m.id === Number(id));
    if (!mascota) return;
    const usuario = JSON.parse(localStorage.getItem('petadopt_usuario') || 'null');
    crearModal();
    const overlay = document.getElementById('modal-adopcion');
    overlay.dataset.mascotaId = String(mascota.id);
    document.getElementById('modal-nombre').textContent = mascota.nombre;
    document.getElementById('form-adopcion').reset();
    document.getElementById('form-adopcion').classList.remove('hidden');
    document.getElementById('modal-exito').classList.add('hidden');
    document.getElementById('modal-alerta').classList.add('hidden');
    document.getElementById('adop-datos-editables').classList.add('hidden');

    // Precargamos el resumen y los campos editables con los datos ya guardados en la sesión
    const nombreCompleto = `${usuario?.nombres || ''} ${usuario?.apellidos || ''}`.trim();
    document.getElementById('adop-resumen-nombre').textContent = nombreCompleto || '—';
    document.getElementById('adop-resumen-correo').textContent = usuario?.correo || '—';
    document.getElementById('adop-resumen-telefono').textContent = usuario?.telefono || '—';
    document.getElementById('adop-nombre').value = nombreCompleto;
    document.getElementById('adop-correo').value = usuario?.correo || '';
    document.getElementById('adop-telefono').value = usuario?.telefono || '';

    overlay.classList.remove('hidden');
  }

  document.addEventListener('submit', async (e) => {
    if (e.target?.id !== 'form-adopcion') return;
    e.preventDefault();

    const alerta = document.getElementById('modal-alerta');
    const overlay = document.getElementById('modal-adopcion');
    const mascota = todasLasMascotas.find((item) => item.id === Number(overlay?.dataset.mascotaId));
    const usuario = JSON.parse(localStorage.getItem('petadopt_usuario') || 'null');
    const nombre = document.getElementById('adop-nombre').value.trim();
    const correo = document.getElementById('adop-correo').value.trim();
    const telefono = document.getElementById('adop-telefono').value.trim();
    const mensaje = document.getElementById('adop-mensaje').value.trim();

    if (!usuario || !usuario.id) {
      alerta.textContent = 'Debes iniciar sesión para enviar una solicitud.';
      alerta.classList.remove('hidden');
      return;
    }

    if (!mascota) {
      alerta.textContent = 'No se encontró la mascota seleccionada.';
      alerta.classList.remove('hidden');
      return;
    }

    if (!nombre || !correo || !telefono) {
      alerta.textContent = 'Por favor completa todos los campos obligatorios.';
      alerta.classList.remove('hidden');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      alerta.textContent = 'Ingresa un correo válido.';
      alerta.classList.remove('hidden');
      return;
    }

    try {
      const respuesta = await fetch('http://localhost:3000/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_mascota: mascota.id,
          id_solicitante: usuario.id,
          nombre_solicitante: nombre,
          correo_solicitante: correo,
          telefono_solicitante: telefono,
          mensaje,
        }),
      });

      const datos = await respuesta.json();
      if (!respuesta.ok) {
        throw new Error(datos.error || 'No se pudo registrar la solicitud.');
      }

      document.getElementById('form-adopcion').classList.add('hidden');
      document.getElementById('modal-exito').classList.remove('hidden');
      alerta.classList.add('hidden');
    } catch (error) {
      alerta.textContent = error.message || 'No se pudo registrar la solicitud.';
      alerta.classList.remove('hidden');
    }
  });

  /* ── Renderizado y Sincronización Inicial Asíncrona ── */
  const listaInicial = await obtenerTodas();
  renderizar(listaInicial);

  if (formFiltro) {
    formFiltro.addEventListener('submit', (e) => { e.preventDefault(); renderizar(filtrar()); });
    formFiltro.querySelectorAll('select').forEach((sel) => {
      sel.addEventListener('change', () => renderizar(filtrar()));
    });
  }
});