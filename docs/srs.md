# 2. SOFTWARE REQUIREMENTS SPECIFICATION (SRS)

## 2.1. Requisitos funcionales

### Autenticación y cuentas

**RF-001.** El sistema deberá permitir la autenticación de los administradores mediante credenciales individuales y robustas.

**RF-002.** El sistema deberá proporcionar a cada participante una cuenta e identificador personal.

**RF-003.** Los integrantes de una misma familia compartirán una contraseña familiar propia de esa familia.

**RF-004.** El sistema deberá permitir que los administradores creen cuentas, asignen participantes a familias y restablezcan las contraseñas familiares.

**RF-005.** Los participantes no podrán modificar sus datos personales ni su pertenencia familiar directamente.

### Administración

**RF-006.** El sistema deberá permitir a los tres administradores globales gestionar todos los eventos.

**RF-007.** El sistema deberá permitir crear, modificar, activar, finalizar y consultar eventos.

**RF-008.** El sistema deberá permitir registrar, modificar y desactivar participantes y familias.

### Eventos y participantes

**RF-009.** Cada evento deberá contar con nombre, año, fecha, presupuesto y estado.

**RF-010.** El sistema deberá permitir inscribir participantes en un evento y asignarles una familia existente.

**RF-011.** Las familias deberán conservarse entre eventos y podrán modificarse por los administradores.

**RF-012.** Cada evento deberá conservar su propia lista de participantes y la información de pertenencia familiar utilizada en ese evento.

### Sorteos

**RF-013.** El sistema deberá generar una asignación uno-a-uno que cumpla las reglas de negocio establecidas.

**RF-014.** El sistema deberá permitir repetir el sorteo, conservando las ejecuciones anteriores en el historial.

**RF-015.** El sistema deberá permitir que cada participante consulte exclusivamente su propia asignación mediante una operación autenticada y autorizada.

## 2.2. Requisitos no funcionales

| ID      | Requisito                                                                                  |
| ------- | ------------------------------------------------------------------------------------------ |
| RNF-001 | Interfaz responsive para móviles, tabletas y escritorio.                                   |
| RNF-002 | Compatibilidad con navegadores modernos.                                                   |
| RNF-003 | Instalación como PWA en dispositivos compatibles.                                          |
| RNF-004 | Contraseñas almacenadas mediante mecanismos de hash seguros.                               |
| RNF-005 | Autorización aplicada en el backend y no solamente en la interfaz.                         |
| RNF-006 | Protección de las credenciales administrativas y secretos de infraestructura.              |
| RNF-007 | Integridad transaccional de las asignaciones.                                              |
| RNF-008 | Conservación del historial de ejecuciones.                                                 |
| RNF-009 | Recuperación del estado visual después de una desconexión.                                 |
| RNF-010 | Arquitectura modular y mantenible.                                                         |
| RNF-011 | Evitar la exposición de asignaciones ajenas mediante respuestas o mensajes en tiempo real. |
| RNF-012 | Minimizar los costos operativos y utilizar servicios gratuitos cuando sea viable.          |

## 2.3. Requisitos de información

El sistema manejará:

- Identidad de usuarios.
- Datos básicos de participantes.
- Familias y sus integrantes.
- Credenciales familiares.
- Eventos.
- Inscripciones a eventos.
- Administradores.
- Ejecuciones de sorteos.
- Asignaciones.
- Estados y tiempos de presentación visual.

No se almacenarán contraseñas en texto plano.
