# Diagrama Entidad-Relación Formal de PetAdopt

Este modelo representa el dominio funcional observado en el proyecto: registro e inicio de sesión, encuesta de aptitud para adopción, publicación de mascotas, catálogo y solicitudes de adopción.

La generalización se modela con `Usuario` como supertipo y `Adoptante`, `Refugio` y `Veterinaria` como subtipos. Tanto `Adoptante` como `Refugio` pueden publicar mascotas para adopción.

```mermaid
erDiagram
    USUARIO {
        int id_usuario PK
        string nombres
        string apellidos
        string correo UK
        string telefono
        string contrasena_hash
        string direccion
        string estado_cuenta
        datetime fecha_registro
    }

    ADOPTANTE {
        int id_usuario PK, FK
        string estado_aptitud
        decimal puntaje_aptitud
        datetime fecha_evaluacion
    }

    REFUGIO {
        int id_usuario PK, FK
        string nombre_organizacion
        string descripcion
        string estado_aprobacion
    }

    VETERINARIA {
        int id_usuario PK, FK
        string nombre_organizacion
        string descripcion
        string estado_aprobacion
    }

    ENCUESTA_APTITUD {
        int id_encuesta PK
        int id_usuario FK
        datetime fecha_aplicacion
        decimal puntaje_total
        boolean apto
    }

    PREGUNTA_ENCUESTA {
        int id_pregunta PK
        int id_encuesta FK
        string texto
        string tipo_respuesta
    }

    RESPUESTA_ENCUESTA {
        int id_respuesta PK
        int id_pregunta FK
        int id_usuario FK
        string valor_respuesta
    }

    MASCOTA {
        int id_mascota PK
        int id_publicador FK
        string nombre
        string tipo
        string tamano
        string temperamento
        string edad
        string ubicacion
        string descripcion
        string estado_adopcion
    }

    PUBLICACION_MASCOTA {
        int id_publicacion PK
        int id_mascota FK
        int id_autor FK
        datetime fecha_publicacion
        string estado_publicacion
    }

    SOLICITUD_ADOPCION {
        int id_solicitud PK
        int id_adoptante FK
        int id_mascota FK
        datetime fecha_solicitud
        string estado
        string observaciones
    }

    USUARIO ||--o| ADOPTANTE : se especializa en
    USUARIO ||--o| REFUGIO : se especializa en
    USUARIO ||--o| VETERINARIA : se especializa en

    USUARIO ||--o{ ENCUESTA_APTITUD : responde
    ENCUESTA_APTITUD ||--|{ PREGUNTA_ENCUESTA : contiene
    PREGUNTA_ENCUESTA ||--o{ RESPUESTA_ENCUESTA : recibe
    USUARIO ||--o{ RESPUESTA_ENCUESTA : emite

    ADOPTANTE ||--o{ PUBLICACION_MASCOTA : publica
    REFUGIO ||--o{ PUBLICACION_MASCOTA : publica
    PUBLICACION_MASCOTA ||--|| MASCOTA : describe
    USUARIO ||--o{ MASCOTA : registra

    ADOPTANTE ||--o{ SOLICITUD_ADOPCION : envía
    MASCOTA ||--o{ SOLICITUD_ADOPCION : recibe
```

## Reglas del modelo

- Todo actor del sistema se identifica en `USUARIO`.
- `ADOPTANTE` se habilita únicamente si la encuesta de aptitud da un resultado favorable.
- `REFUGIO` y `VETERINARIA` representan organizaciones que también se registran como usuarios del sistema.
- Una `MASCOTA` puede aparecer en el catálogo cuando existe una `PUBLICACION_MASCOTA` asociada.
- Las `SOLICITUD_ADOPCION` permiten rastrear qué adoptante pidió qué mascota y en qué estado está el proceso.

## Observación de negocio

La encuesta actúa como filtro de negocio para la adopción. En la práctica, el sistema puede permitir que un usuario primero complete la encuesta y luego, si aprueba, se active como `ADOPTANTE`.

## Descripción detallada de tablas, atributos y relaciones

A continuación se incluye una explicación breve y práctica de cada entidad del modelo: propósito, atributos más importantes y relaciones relevantes.

- **USUARIO**
    - Propósito: Supertipo que centraliza la información común de todas las cuentas (personas y organizaciones).
    - Atributos clave: `id_usuario` (PK), `correo` (UK), `nombres`, `apellidos`, `telefono`, `contrasena_hash`, `direccion`, `estado_cuenta`, `fecha_registro`.
    - Relaciones: ISA → `ADOPTANTE`, `REFUGIO`, `VETERINARIA`. 1:N con `ENCUESTA_APTITUD` y `RESPUESTA_ENCUESTA`; 1:N con `MASCOTA` (registro/publicación).

- **ADOPTANTE**
    - Propósito: Subtipo de `USUARIO` que representa a la persona que solicita adoptar.
    - Atributos clave: `id_usuario` (PK, FK), `estado_aptitud`, `puntaje_aptitud`, `fecha_evaluacion`.
    - Relaciones: 1:N con `SOLICITUD_ADOPCION` (envía solicitudes); 1:N con `PUBLICACION_MASCOTA` si el adoptante puede publicar.

- **REFUGIO**
    - Propósito: Subtipo de `USUARIO` que administra colecciones de mascotas y publicaciones.
    - Atributos clave: `id_usuario` (PK, FK), `nombre_organizacion`, `descripcion`, `estado_aprobacion`.
    - Relaciones: 1:N con `PUBLICACION_MASCOTA` (publica mascotas); hereda atributos generales de `USUARIO`.

- **VETERINARIA**
    - Propósito: Subtipo de `USUARIO` opcional para instituciones veterinarias asociadas.
    - Atributos clave: `id_usuario` (PK, FK), `nombre_organizacion`, `descripcion`, `estado_aprobacion`.
    - Relaciones: similar a `REFUGIO` (puede publicar o asociarse a mascotas/servicios según reglas de negocio).

- **ENCUESTA_APTITUD**
    - Propósito: Registro de una aplicación de encuesta para evaluar la idoneidad del usuario como adoptante.
    - Atributos clave: `id_encuesta` (PK), `id_usuario` (FK), `fecha_aplicacion`, `puntaje_total`, `apto` (booleano).
    - Relaciones: 1:N con `PREGUNTA_ENCUESTA`; 1:N con `RESPUESTA_ENCUESTA` (vía preguntas/usuario).

- **PREGUNTA_ENCUESTA**
    - Propósito: Define las preguntas pertenecientes a una encuesta concreta.
    - Atributos clave: `id_pregunta` (PK), `id_encuesta` (FK), `texto`, `tipo_respuesta`.
    - Relaciones: N:1 hacia `ENCUESTA_APTITUD`; 1:N hacia `RESPUESTA_ENCUESTA`.

- **RESPUESTA_ENCUESTA**
    - Propósito: Guarda la respuesta de un usuario a una pregunta concreta (auditable).
    - Atributos clave: `id_respuesta` (PK), `id_pregunta` (FK), `id_usuario` (FK), `valor_respuesta`.
    - Relaciones: N:1 con `PREGUNTA_ENCUESTA` y N:1 con `USUARIO`.

- **MASCOTA**
    - Propósito: Representa a la mascota que puede ser publicada para adopción.
    - Atributos clave: `id_mascota` (PK), `id_publicador` (FK), `nombre`, `tipo`, `tamano`, `temperamento`, `edad`, `ubicacion`, `descripcion`, `estado_adopcion`.
    - Relaciones: 1:1 o 1:N con `PUBLICACION_MASCOTA` (dependiendo de si una mascota puede tener múltiples publicaciones); 1:N con `SOLICITUD_ADOPCION`.

- **PUBLICACION_MASCOTA**
    - Propósito: Entidad que materializa la presencia de una mascota en el catálogo (metadatos de publicación).
    - Atributos clave: `id_publicacion` (PK), `id_mascota` (FK), `id_autor` (FK), `fecha_publicacion`, `estado_publicacion`.
    - Relaciones: N:1 con `MASCOTA`; N:1 con `USUARIO` (autor — `ADOPTANTE` o `REFUGIO`).

- **SOLICITUD_ADOPCION**
    - Propósito: Rastrea las solicitudes que hacen los adoptantes sobre mascotas.
    - Atributos clave: `id_solicitud` (PK), `id_adoptante` (FK), `id_mascota` (FK), `fecha_solicitud`, `estado`, `observaciones`.
    - Relaciones: N:1 con `ADOPTANTE`; N:1 con `MASCOTA`.

## Notas finales y recomendaciones

- Es recomendable definir explícitamente las cardinalidades finales (1:1, 1:N, N:M) en la implementación de la base de datos y añadir tablas puente si surgen relaciones N:M.
- Indexar `id_usuario`, `id_mascota`, `id_encuesta` y los campos UK (`correo`) para consultas y restricciones.
- Considerar auditar cambios de `estado` (publicaciones, solicitudes, aprobaciones) en tablas de historial si se requiere trazabilidad completa.

Si quieres, puedo añadir en este mismo `docs/diagrama-ER.md` un ejemplo de sentencias SQL DDL para crear estas tablas con claves y FK — dime si lo generamos (MySQL/PostgreSQL/SQLite).
