/**
 * main.js — PetAdopt
 * Funciones compartidas: sesión simulada, estado del nav, animaciones de entrada.
 */

/* ─── Sesión simulada con localStorage ─── */
const Sesion = {
  CLAVE: 'petadopt_usuario',

  guardar(datos) {
    localStorage.setItem(this.CLAVE, JSON.stringify(datos));
  },

  obtener() {
    try {
      return JSON.parse(localStorage.getItem(this.CLAVE));
    } catch {
      return null;
    }
  },

  cerrar() {
    localStorage.removeItem(this.CLAVE);
  },

  activa() {
    return !!this.obtener();
  },
};

/* ─── Adaptar navegación según sesión ─── */
function actualizarNav() {
  const usuario = Sesion.obtener();

  // Buscamos los links de login / registro en cualquier página
  const linksLogin = document.querySelectorAll('a[href*="login.html"]');
  const linksRegistro = document.querySelectorAll('a[href*="register.html"]');

  if (!usuario) return; // sin sesión → mantener links por defecto

  // Si hay sesión reemplazamos los botones por nombre + cerrar sesión
  linksLogin.forEach((el) => {
    const contenedor = el.closest('div');
    if (!contenedor) return;

    // Crear link de perfil
    const linkPerfil = document.createElement('a');
    linkPerfil.href = 'perfil.html';
    // Ajustar ruta relativa
    if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
      linkPerfil.href = 'frontend/pages/perfil.html';
    }
    linkPerfil.className = el.className;
    linkPerfil.textContent = `Hola, ${usuario.nombres?.split(' ')[0] || 'Usuario'}`;

    el.replaceWith(linkPerfil);
  });

  linksRegistro.forEach((el) => {
    const btnCerrar = document.createElement('button');
    btnCerrar.type = 'button';
    btnCerrar.className = el.className;
    btnCerrar.textContent = 'Cerrar sesión';
    btnCerrar.addEventListener('click', () => {
      Sesion.cerrar();
      window.location.reload();
    });
    el.replaceWith(btnCerrar);
  });
}

/* ─── Animaciones de entrada con IntersectionObserver ─── */
function iniciarAnimaciones() {
  const elementos = document.querySelectorAll('.revelar');
  if (!elementos.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revelar--visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  elementos.forEach((el) => observer.observe(el));
}

/* ─── Estilos de animación inyectados dinámicamente ─── */
(function inyectarEstilos() {
  if (document.getElementById('petadopt-anim')) return;
  const style = document.createElement('style');
  style.id = 'petadopt-anim';
  style.textContent = `
    .revelar {
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.5s ease, transform 0.5s ease;
    }
    .revelar--visible {
      opacity: 1;
      transform: translateY(0);
    }
  `;
  document.head.appendChild(style);
})();

/* ─── Inicialización al cargar DOM ─── */
document.addEventListener('DOMContentLoaded', () => {
  actualizarNav();
  iniciarAnimaciones();
});

// Exportar para uso en otros scripts
window.PetAdopt = { Sesion };
