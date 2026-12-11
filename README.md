**Versión:** 1.1  
**Fecha:** 11 de diciembre de 2026  
**Estado:** Especificación funcional y técnica consolidada  
**Tipo de proyecto:** Aplicación web progresiva (PWA)

---

# 1. PROJECT BRIEF

## 1.1. Descripción general

Amigo Secreto es una aplicación web destinada a organizar sorteos familiares de Navidad. Permitirá administrar participantes, familias y eventos independientes por año, ejecutar sorteos centralizados y revelar individualmente los resultados mediante una experiencia visual interactiva.

La aplicación estará diseñada para aproximadamente 70 participantes, con posibilidad de crecimiento.

El proyecto prioriza:

- Simplicidad de uso.
- Seguridad razonable para un entorno familiar.
- Conservación de eventos e históricos.
- Experiencia interactiva durante el sorteo.
- Compatibilidad con dispositivos móviles.
- Costos de infraestructura cercanos a cero.

## 1.2. Objetivos

1. Digitalizar la administración de los eventos de Amigo Secreto.
2. Automatizar la asignación de participantes.
3. Garantizar que cada participante tenga un único destinatario.
4. Evitar que una persona se asigne a sí misma.
5. Gestionar restricciones de género sin bloquear el sorteo cuando no exista una solución perfecta.
6. Permitir que los participantes consulten individualmente sus resultados.
7. Conservar los eventos y las ejecuciones históricas.
8. Ofrecer una experiencia visual mediante ruletas individuales sincronizadas.

## 1.3. Alcance del producto

### Incluido en el MVP

- Autenticación de administradores y participantes.
- Tres administradores globales.
- Gestión de usuarios y familias.
- Gestión de eventos anuales.
- Inscripción de participantes en eventos.
- Configuración del presupuesto y fecha del evento.
- Ejecución centralizada del sorteo.
- Restricciones de asignación.
- Ruletas individuales animadas.
- Comunicación en tiempo real.
- Consulta individual del resultado.
- Historial de sorteos.
- Aplicación responsive.
- PWA instalable en Android.

### Fuera del alcance inicial

- Listas de deseos.
- Chat entre participantes.
- Recomendaciones de regalos.
- Integración obligatoria con WhatsApp.
- Verificación mediante OTP telefónico.
- Aplicación Android nativa.
- Compras o gestión de regalos.
- Algoritmos para evitar repetir asignaciones de años anteriores.

## 1.4. Usuarios del sistema

| Tipo          | Descripción                                               |
| ------------- | --------------------------------------------------------- |
| Administrador | Gestiona todos los eventos, usuarios, familias y sorteos. |
| Participante  | Consulta el evento y su asignación individual.            |

Los tres administradores tendrán acceso global a todos los eventos. No se crearán administradores independientes por evento.

---

[continuar](docs/srs.md)
