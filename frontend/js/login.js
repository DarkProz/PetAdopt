/**
 * login.js — PetAdopt
 */

document.addEventListener('DOMContentLoaded', () => {
  // CAMBIO AQUÍ: Ahora busca directamente por ID para mayor seguridad
  const form = document.getElementById('form-login');
  const inputCorreo = document.getElementById('correo-login');
  const inputPassword = document.getElementById('contrasena-login');

  if (!form) return;

  function marcarError(input, mensaje) {
    input.classList.add('border-red-400', 'ring-1', 'ring-red-300');
    input.classList.remove('border-gray-200');
    let span = input.nextElementSibling;
    if (!span || !span.classList.contains('error-msg')) {
      span = document.createElement('span');
      span.className = 'error-msg text-xs text-red-600 mt-1 block';
      input.insertAdjacentElement('afterend', span);
    }
    span.textContent = mensaje;
  }

  function limpiarError(input) {
    input.classList.remove('border-red-400', 'ring-1', 'ring-red-300');
    input.classList.add('border-gray-200');
    const span = input.nextElementSibling;
    if (span && span.classList.contains('error-msg')) span.textContent = '';
  }

  function mostrarAlerta(mensaje, tipo = 'error') {
    let alerta = document.getElementById('login-alerta');
    if (!alerta) {
      alerta = document.createElement('div');
      alerta.id = 'login-alerta';
      form.insertAdjacentElement('beforebegin', alerta);
    }
    const colores = tipo === 'exito'
      ? 'bg-green-50 border border-green-200 text-green-800'
      : 'bg-red-50 border border-red-200 text-red-700';
    alerta.className = `${colores} rounded-xl px-4 py-3 text-sm mb-4`;
    alerta.textContent = mensaje;
    alerta.hidden = false;
  }

  inputCorreo.addEventListener('input', () => limpiarError(inputCorreo));
  inputPassword.addEventListener('input', () => limpiarError(inputPassword));

  // Función asíncrona conectada al Backend de Node/Express
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const correo = inputCorreo.value.trim();
    const password = inputPassword.value;

    // Validar correo
    if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      marcarError(inputCorreo, 'Ingresa un correo electrónico válido.');
      return;
    } else {
      limpiarError(inputCorreo);
    }

    // Validar contraseña
    if (!password) {
      marcarError(inputPassword, 'Ingresa tu contraseña.');
      return;
    } else {
      limpiarError(inputPassword);
    }

    try {
      // Envío de datos al endpoint en PostgreSQL
      const respuesta = await fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ correo, password })
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        // Muestra el mensaje enviado por express ("Correo o contraseña incorrectos")
        mostrarAlerta(datos.error || 'Error al iniciar sesión.');
        return;
      }

      // Guardamos la sesión del usuario activo en el LocalStorage
      localStorage.setItem('petadopt_usuario', JSON.stringify(datos.usuario));
      mostrarAlerta('¡Bienvenido/a! Redirigiendo…', 'exito');

      setTimeout(() => {
        window.location.href = '../../index.html';
      }, 1000);

    } catch (error) {
      console.error('Error de conexión:', error);
      mostrarAlerta('No se pudo conectar con el servidor. Verifica que tu backend esté corriendo.');
    }
  });
});
