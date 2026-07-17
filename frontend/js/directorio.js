/**
 * directorio.js — PetAdopt
 * Muestra refugios y veterinarias leyendo exclusivamente desde la base de datos
 * a través de la API REST.
 */

const esVeterinarias = window.location.pathname.includes('veterinarias');
const ENDPOINT = esVeterinarias ? 'http://localhost:3000/api/veterinarias' : 'http://localhost:3000/api/refugios';
const ROL = esVeterinarias ? 'veterinaria' : 'refugio';

let listaCompleta = [];

async function obtenerTodos() {
  try {
    const respuesta = await fetch(ENDPOINT);
    if (!respuesta.ok) throw new Error('Servidor offline');
    const desdeBD = await respuesta.json();

    listaCompleta = desdeBD.map(u => {
      const nombre = u.nombre || u.nombre_organizacion || 'Sin nombre';
      const direccion = u.direccion || u.direccion_zona || 'Chimbote';
      const foto = u.imagen_url || u.foto_fachada || '';
      const descripcion = u.descripcion || `Somos un ${ROL} registrado en PetAdopt.`;
      const telefono = u.telefono || '—';
      const correo = u.correo || '—';

      return {
        id: u.id,
        nombre,
        zona: direccion,
        telefono,
        correo,
        fotoFachada: foto,
        descripcion,
        capacidad: u.capacidad ?? '—',
        especialidad: u.servicios || '—',
        horario: u.horario || 'Consultar por teléfono',
        tipoCuenta: ROL,
      };
    });
  } catch (error) {
    console.warn('Conexión fallida con server.js:', error.message);
    listaCompleta = null; // null = error de conexión, distinto de "lista vacía"
  }
  return listaCompleta;
}

function crearTarjeta(item) {
  const card = document.createElement('article');
  card.className = 'rounded-2xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col gap-3 transition-shadow hover:shadow-md';
  const extraLabel = esVeterinarias
    ? `<span class="text-xs bg-blue-100 text-blue-700 font-medium px-2 py-0.5 rounded-full">${item.horario !== 'Consultar por teléfono' ? item.horario : 'Veterinaria'}</span>`
    : `<span class="text-xs bg-green-100 text-green-700 font-medium px-2 py-0.5 rounded-full">${item.capacidad !== '—' ? 'Cap: ' + item.capacidad : 'Refugio'}</span>`;
  const imagenFachada = item.fotoFachada
    ? `<img src="${item.fotoFachada}" alt="Fachada de ${item.nombre}" class="h-40 w-full rounded-xl object-cover" />`
    : `<div class="flex h-40 w-full items-center justify-center rounded-xl bg-orange-50 text-sm text-gray-500">Sin foto de fachada</div>`;
  card.innerHTML = `
    ${imagenFachada}
    <div class="flex items-start justify-between gap-2 flex-wrap">
      <div class="flex items-center gap-1 flex-wrap">
        <h3 class="text-lg font-bold text-gray-800">${item.nombre}</h3>
      </div>${extraLabel}
    </div>
    <p class="text-sm text-gray-600 leading-relaxed">${item.descripcion}</p>
    <ul class="text-xs text-gray-500 space-y-1">
      <li>📍 ${item.zona}</li>
      <li>🕐 ${item.horario}</li>
      <li>📞 ${item.telefono}</li>
      <li>✉️ ${item.correo}</li>
    </ul>
    <button class="btn-contactar mt-auto rounded-xl bg-[#EA7C2E] px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 transition-colors">Contactar</button>`;
  card.querySelector('.btn-contactar').addEventListener('click', () => abrirModalContacto(item));
  return card;
}

function renderizar(lista) {
  const contenedorVacio = document.getElementById('directorio-vacio');
  const grid = document.getElementById('directorio-grid');
  if (!grid) return;

  grid.innerHTML = '';

  if (lista === null) {
    // Error de conexión con el backend
    if (contenedorVacio) contenedorVacio.classList.add('hidden');
    grid.innerHTML = '<p class="col-span-full text-center text-gray-500 py-12">No se pudo conectar con el servidor. Verifica que el backend esté corriendo.</p>';
    return;
  }

  if (!lista.length) {
    if (contenedorVacio) contenedorVacio.classList.remove('hidden');
    return;
  }

  if (contenedorVacio) contenedorVacio.classList.add('hidden');
  lista.forEach(item => grid.appendChild(crearTarjeta(item)));
}

function crearModalContacto() {
  if (document.getElementById('modal-contacto')) return;
  const overlay = document.createElement('div');
  overlay.id = 'modal-contacto';
  overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 hidden';
  overlay.innerHTML = `
    <div role="dialog" aria-modal="true" class="relative w-1200px max-w-sm rounded-2xl bg-white p-6 shadow-xl">
      <button id="mc-cerrar" class="absolute right-4 top-4 text-gray-400 hover:text-gray-700 text-xl">&times;</button>
      <h2 class="text-xl font-bold text-gray-800 mb-1">Contactar</h2>
      <p id="mc-nombre" class="text-sm text-gray-500 mb-4"></p>
      <ul id="mc-datos" class="text-sm text-gray-700 space-y-2 mb-5"></ul>
      <form id="form-contacto" novalidate class="space-y-3">
        <div>
          <label class="block text-sm font-medium text-gray-700" for="mc-tu-nombre">Tu nombre</label>
          <input id="mc-tu-nombre" type="text" placeholder="Nombre completo" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700" for="mc-tu-correo">Tu correo</label>
          <input id="mc-tu-correo" type="email" placeholder="tu@correo.com" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700" for="mc-mensaje">Mensaje</label>
          <textarea id="mc-mensaje" rows="3" placeholder="¿En qué puedo ayudar?" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-200"></textarea>
        </div>
        <div id="mc-alerta" class="text-xs text-red-600 hidden"></div>
        <div class="flex gap-3 pt-1">
          <button type="button" id="mc-cancelar" class="flex-1 rounded-xl border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Cancelar</button>
          <button type="submit" class="flex-1 rounded-xl bg-[#EA7C2E] px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600">Enviar</button>
        </div>
      </form>
      <div id="mc-exito" class="hidden text-center py-6">
        <div class="text-4xl mb-3">✉️</div>
        <h3 class="font-bold text-gray-800">¡Mensaje enviado!</h3>
        <p class="text-sm text-gray-500 mt-1">Te responderán pronto.</p>
        <button id="mc-ok" class="mt-4 rounded-xl bg-[#EA7C2E] px-6 py-2 text-sm font-semibold text-white">Cerrar</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const cerrar = () => overlay.classList.add('hidden');
  overlay.addEventListener('click', e => { if (e.target === overlay) cerrar(); });
  document.getElementById('mc-cerrar').addEventListener('click', cerrar);
  document.getElementById('mc-cancelar').addEventListener('click', cerrar);
  document.getElementById('mc-ok').addEventListener('click', cerrar);
  document.getElementById('form-contacto').addEventListener('submit', e => {
    e.preventDefault();
    const alerta = document.getElementById('mc-alerta');
    const nombre = document.getElementById('mc-tu-nombre').value.trim();
    const correo = document.getElementById('mc-tu-correo').value.trim();
    if (!nombre || !correo) { alerta.textContent = 'Nombre y correo son obligatorios.'; alerta.classList.remove('hidden'); return; }
    alerta.classList.add('hidden');
    document.getElementById('form-contacto').classList.add('hidden');
    document.getElementById('mc-exito').classList.remove('hidden');
  });
}

function abrirModalContacto(item) {
  crearModalContacto();
  const overlay = document.getElementById('modal-contacto');
  document.getElementById('mc-nombre').textContent = item.nombre;
  document.getElementById('mc-datos').innerHTML = `
    <li>📞 <a href="tel:${item.telefono}" class="text-[#EA7C2E] hover:underline">${item.telefono}</a></li>
    <li>✉️ <a href="mailto:${item.correo}" class="text-[#EA7C2E] hover:underline">${item.correo}</a></li>`;
  document.getElementById('form-contacto').reset();
  document.getElementById('form-contacto').classList.remove('hidden');
  document.getElementById('mc-exito').classList.add('hidden');
  document.getElementById('mc-alerta').classList.add('hidden');
  overlay.classList.remove('hidden');
}

function agregarBuscador() {
  if (document.getElementById('buscar-directorio')) return;
  const hero = document.querySelector('section');
  if (!hero) return;
  const wrap = document.createElement('div');
  wrap.className = 'max-w-6xl mx-auto px-4 sm:px-6 mt-6';
  wrap.innerHTML = `<div class="relative"><input id="buscar-directorio" type="search" placeholder="Buscar por nombre o zona…" class="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 py-2.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-200" /></div>`;
  hero.insertAdjacentElement('afterend', wrap);
  document.getElementById('buscar-directorio').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    if (!listaCompleta) return;
    renderizar(listaCompleta.filter(item => item.nombre.toLowerCase().includes(q) || item.zona.toLowerCase().includes(q)));
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const lista = await obtenerTodos();
  renderizar(lista);
  agregarBuscador();
});