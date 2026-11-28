# BeautySpot — Sistema de Gestión de Citas y Servicios

Aplicación web de 3 capas para la gestión de citas de un spa / salón de
belleza. Proyecto de **Desarrollo de Aplicaciones Empresariales**:
backend en **Spring Boot**, frontend en **React** y base de datos **MySQL**.

**Autor:** Santiago Rios Manrique
**Repositorio (fuentes):** https://github.com/santiagorios117/BeautySpot

---

## Contenido del proyecto (guía rápida)

| Entregable | Dónde está |
|---|---|
| Fuentes del proyecto | Este repositorio de GitHub |
| Documento guía (este README) | `README.md` |
| Backend en Spring Boot | `backend/` |
| Frontend en React | `frontend/` |
| Script de la base de datos | `docs/beautyspot_db_mysql.sql` |
| Diagrama entidad-relación (DER) | `docs/der.png` |
| Requerimientos funcionales y no funcionales | `docs/requerimientos_funcionales.md` |

---

## 1. Arquitectura (3 capas)

```
┌──────────────────────┐   HTTP / JSON   ┌──────────────────────┐   JDBC   ┌──────────────┐
│  Frontend             │ ──────────────▶ │  Backend              │ ───────▶ │  Base de     │
│  React 18 + Vite      │ ◀────────────── │  Spring Boot (REST)   │ ◀─────── │  datos       │
│  (fetch a /api)       │                 │  Spring Security      │          │  MySQL 8     │
│                       │                 │  Spring Data JPA      │          │              │
└──────────────────────┘                 └──────────────────────┘          └──────────────┘
```

- **Presentación:** `frontend/` — aplicación **React** (componentes funcionales
  y hooks) que consume la API REST con `fetch`.
- **Lógica de negocio / API:** Spring Boot 3.3 (`controller` → `service` →
  `repository`), autenticación HTTP Basic + BCrypt.
- **Datos:** **MySQL 8** (`beautyspot_db`). Hibernate crea/ajusta las tablas
  al arrancar. Existe un perfil alternativo `h2` para correr sin MySQL.

## 2. Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Java 17, Spring Boot 3.3.4, Spring Web, Spring Data JPA, Spring Security, Bean Validation, Maven |
| Frontend | React 18, Vite 5, JavaScript, CSS |
| Base de datos | MySQL 8 (driver `mysql-connector-j`); H2 como alternativa |

## 3. Cómo ejecutar el proyecto

Requisitos: JDK 17+, Maven, Node.js 18+ y MySQL 8 corriendo en `localhost:3306`.

### 3.1 Base de datos (solo la primera vez)

En MySQL Workbench abre y ejecuta `docs/crear_usuario_mysql.sql`. Crea la
base `beautyspot_db` y el usuario `beautyspot` / `beautyspot123` (solo
accesible desde este PC), que es el que usa la app por defecto.

Las tablas y los datos de prueba los crea la aplicación sola al arrancar.
Si se prefiere crearlas a mano, ejecutar `docs/beautyspot_db_mysql.sql`.

### 3.2 Opción A — Todo en un solo comando (recomendada para la demo)

El frontend React ya está compilado dentro de Spring Boot
(`backend/src/main/resources/static`), así que basta con:

```powershell
cd backend
mvn spring-boot:run
```

Abrir **http://localhost:8080**.

Si el puerto 8080 está ocupado, usar `.\iniciar.ps1` (arranca en el 8081).
Para usar otro usuario de MySQL, definir `DB_USER` y `DB_PASSWORD` antes de
arrancar.

### 3.3 Opción B — Modo desarrollo de React (con recarga en caliente)

Con el backend corriendo en el 8081 (`.\iniciar.ps1`), en otra terminal:

```powershell
cd frontend
npm install
npm run dev
```

Abrir **http://localhost:5173**. Vite reenvía las llamadas `/api` al backend
(configurable con la variable `BACKEND_URL`).

### 3.4 Volver a compilar el frontend dentro del backend

Después de cambiar código en `frontend/src`:

```powershell
cd frontend
npm run build
```

Esto regenera `backend/src/main/resources/static` con la nueva versión.

### Usuarios de prueba (creados automáticamente al arrancar)

| Rol      | Email                       | Password     |
|----------|-----------------------------|--------------|
| ADMIN    | admin@beautyspot.com        | admin123     |
| CLIENTE  | camila.torres@mail.com      | cliente123   |

También se puede crear una cuenta de cliente desde la pantalla
"Crear cuenta", o vía `POST /api/auth/registro`.

### Correr sin MySQL (perfil H2)

```powershell
mvn spring-boot:run "-Dspring-boot.run.profiles=h2"
```

Usa una base H2 en archivo (`backend/data/`), con consola en
http://localhost:8080/h2-console (JDBC URL `jdbc:h2:file:./data/beautyspot`,
usuario `sa`, sin contraseña).

## 4. Funcionalidades (CRUD)

| Módulo | Operaciones | Rol |
|---|---|---|
| Servicios | Listar (público), crear, editar, eliminar | ADMIN |
| Clientes | Listar, crear, editar, eliminar | ADMIN |
| Citas | Agendar, ver historial, cancelar (cliente); listar todas, cambiar estado, eliminar (admin) | CLIENTE / ADMIN |
| Usuarios | Listar, crear, editar, eliminar | ADMIN |
| Panel | Indicadores del negocio (citas por estado, ingresos, servicios top, próximas citas) | ADMIN |

### Reglas de negocio de las citas (RF-10)

Implementadas en `CitaService` y verificadas con pruebas unitarias:

- No se pueden agendar citas en fechas u horas pasadas.
- La cita debe empezar y terminar dentro del horario del spa (**08:00 - 19:00**),
  teniendo en cuenta la duración del servicio.
- No se permiten dos citas activas (pendiente/confirmada) que se crucen en el
  tiempo. Ejemplo: si hay un masaje de 10:00 a 11:00, no se acepta otra cita a las 10:30.
- Un cliente solo puede ver, agendar y cancelar **sus propias** citas
  (aunque llame a la API directamente). El administrador puede gestionar todas.
- Solo se cancelan citas pendientes o confirmadas que aún no han ocurrido.

Si una regla no se cumple, la API responde `409 Conflict` con un mensaje claro;
si el usuario no tiene permiso, responde `403 Forbidden`.

### Panel de estadísticas (RF-11)

`GET /api/estadisticas` (solo ADMIN) usa consultas JPQL propias
(`@Query` con `group by` y `sum`) en `CitaRepository` para calcular los
indicadores que se muestran en la pestaña **Panel** del frontend.

Componentes React principales (`frontend/src`):

- `App.jsx` — navegación por pestañas según el rol del usuario.
- `api.js` — cliente HTTP (`fetch`) y manejo de credenciales.
- `pages/` — `Login`, `Panel`, `Servicios`, `Clientes`, `Citas`, `Usuarios`.
- `components/` — `FormModal` (formulario reutilizado por los 4 CRUD) y `Toast` (mensajes).

## 5. Pruebas unitarias

`backend/src/test` contiene 17 pruebas con **JUnit 5 + Mockito + AssertJ**
que verifican las reglas de negocio de las citas (fechas pasadas, horario,
cruces, permisos, cancelaciones) y el cálculo de estadísticas. Los
repositorios se simulan con Mockito y la fecha se fija con un `Clock`, así
que no necesitan base de datos.

```powershell
cd backend
mvn test
```

## 6. Seguridad (autenticación)

- Las contraseñas se almacenan **cifradas con BCrypt**, nunca en texto plano.
- La autenticación usa **HTTP Basic**: el frontend guarda las credenciales
  codificadas en Base64 en `sessionStorage` tras un login válido y las
  reenvía en el header `Authorization` en cada petición.
- Autorización por rol con `@PreAuthorize`:
  - **ADMIN**: CRUD completo de usuarios, clientes, servicios y citas.
  - **CLIENTE**: ver el catálogo, agendar citas, ver su historial
    (`/api/citas/mis-citas`) y cancelar sus citas.
  - El catálogo (`GET /api/servicios`) y el registro
    (`POST /api/auth/registro`) son públicos; el resto exige autenticación.

## 7. Endpoints de la API REST

| Método | Endpoint                         | Acceso           | Descripción                          |
|--------|-----------------------------------|-------------------|---------------------------------------|
| POST   | `/api/auth/registro`              | Público           | Registrar un nuevo cliente            |
| GET    | `/api/auth/me`                    | Autenticado       | Datos del usuario autenticado         |
| GET    | `/api/servicios`                  | Público           | Listar servicios                      |
| POST/PUT/DELETE | `/api/servicios/{id}`    | ADMIN             | CRUD de servicios                     |
| GET    | `/api/clientes`                   | ADMIN             | Listar clientes                       |
| GET    | `/api/clientes/mi-perfil`         | CLIENTE           | Perfil del cliente autenticado        |
| POST/PUT/DELETE | `/api/clientes/{id}`     | ADMIN             | CRUD de clientes                      |
| GET    | `/api/citas`                      | ADMIN             | Listar todas las citas                |
| GET    | `/api/citas/mis-citas`            | CLIENTE           | Historial de citas propio             |
| POST   | `/api/citas`                      | Autenticado       | Agendar cita                          |
| PATCH  | `/api/citas/{id}/cancelar`        | Autenticado       | Cancelar una cita                     |
| PATCH  | `/api/citas/{id}/estado`          | ADMIN             | Cambiar estado de una cita            |
| PUT/DELETE | `/api/citas/{id}`             | ADMIN             | Editar / eliminar cita                |
| GET/POST/PUT/DELETE | `/api/usuarios/**`   | ADMIN             | CRUD de usuarios                      |
| GET    | `/api/estadisticas`               | ADMIN             | Indicadores del panel                 |

## 8. Estructura del repositorio

```
BeautySpot/
├── README.md                          <- Documento guía del proyecto
├── backend/                           <- Backend Spring Boot (Maven)
│   ├── pom.xml
│   ├── iniciar.ps1                    <- Arranque rápido en el puerto 8081
│   └── src/main/
│       ├── java/com/beautyspot/
│       │   ├── model/                 <- Entidades JPA (Usuario, Cliente, Servicio, Cita)
│       │   ├── repository/            <- Repositorios Spring Data JPA
│       │   ├── service/               <- Lógica de negocio
│       │   ├── controller/            <- Controladores REST
│       │   ├── config/                <- Seguridad (Spring Security)
│       │   ├── dto/                   <- DTOs de entrada/salida
│       │   └── exception/             <- Manejo global de errores (404, 403, 409, 400)
│       └── resources/
│           ├── application.properties     <- Configuración MySQL
│           ├── application-h2.properties  <- Perfil alternativo H2
│           └── static/                    <- Build de React (generado con npm run build)
│   └── src/test/java/com/beautyspot/service/  <- Pruebas unitarias (JUnit + Mockito)
├── frontend/                          <- Frontend React (Vite)
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx, App.jsx, api.js, styles.css
│       ├── pages/                     <- Login, Panel, Servicios, Clientes, Citas, Usuarios
│       └── components/                <- FormModal, Toast
└── docs/
    ├── requerimientos_funcionales.md
    ├── der.png                        <- Diagrama entidad-relación
    ├── beautyspot_db_mysql.sql        <- Script de creación de la BD + datos de prueba
    └── crear_usuario_mysql.sql        <- Crea el usuario MySQL de la aplicación
```

## 9. Base de datos

### Script

`docs/beautyspot_db_mysql.sql` crea la base `beautyspot_db`, las 4 tablas
con sus llaves primarias y foráneas, e inserta los datos de prueba.

### Diagrama entidad-relación

![Diagrama entidad-relación](docs/der.png)

Entidades: **usuario** (autenticación), **cliente**, **servicio**, **cita**.
Relaciones: un usuario tiene a lo sumo un cliente asociado (1 a 0..1); un
cliente puede tener muchas citas (1 a 0..*); un servicio puede estar en
muchas citas (1 a 0..*).

## 10. Requerimientos funcionales

Ver `docs/requerimientos_funcionales.md` para el listado completo (RF-01 a
RF-11) con su correspondencia a los endpoints que los implementan.
