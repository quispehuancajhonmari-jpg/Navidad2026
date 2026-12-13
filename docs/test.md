# 7. PLAN DE PRUEBAS Y ACEPTACIÓN

## 7.1. Pruebas funcionales

| ID     | Prueba                    | Resultado esperado                                                |
| ------ | ------------------------- | ----------------------------------------------------------------- |
| PF-001 | Crear un evento           | El evento se registra correctamente.                              |
| PF-002 | Modificar un evento       | Los datos se actualizan.                                          |
| PF-003 | Crear una familia         | La familia queda disponible.                                      |
| PF-004 | Modificar integrantes     | Se actualiza la composición sin alterar históricos.               |
| PF-005 | Registrar participantes   | Se crean cuentas e inscripciones correctamente.                   |
| PF-006 | Iniciar sesión familiar   | Se autentica la identidad individual con la credencial familiar.  |
| PF-007 | Restablecer contraseña    | La nueva credencial funciona para los integrantes.                |
| PF-008 | Ejecutar sorteo           | Se genera una asignación válida.                                  |
| PF-009 | Repetir sorteo            | Se crea una nueva ejecución y se conserva la anterior.            |
| PF-010 | Consultar resultado       | Cada participante recibe exclusivamente su asignación.            |
| PF-011 | Reconectar                | Se recupera el estado de presentación.                            |
| PF-012 | Administrador alternativo | Cualquiera de los tres administradores puede gestionar el evento. |

## 7.2. Pruebas del algoritmo

Se deberán verificar:

1. Ningún participante se asigna a sí mismo.
2. Cada participante tiene exactamente un destinatario.
3. Cada participante aparece exactamente una vez como destinatario.
4. El algoritmo funciona con cantidades pares e impares.
5. La composición familiar no altera las reglas del sorteo.
6. Se maximiza la cantidad de asignaciones entre categorías de género diferentes cuando sea posible.
7. Las excepciones de género quedan identificadas.
8. Una ejecución inválida no se publica.
9. Una nueva ejecución no elimina la anterior.
10. No se producen asignaciones duplicadas por solicitudes simultáneas.

Se recomienda realizar pruebas con:

- 2 participantes.
- 3 participantes.
- 10 participantes.
- 30 participantes.
- 70 participantes.
- Diferentes distribuciones de categorías de género.
- Participantes con categoría no especificada.

## 7.3. Pruebas de seguridad

- Un participante no puede consultar el resultado de otro.
- Un participante no puede ejecutar sorteos.
- Un participante no puede modificar su familia.
- Un participante no puede modificar datos de otros usuarios.
- Un administrador puede gestionar todos los eventos.
- Un usuario no autenticado

## 7.4. Pruebas de PWA, responsive y accesibilidad (Fase 6)

| ID      | Prueba                                     | Resultado esperado                                                                          |
| ------- | ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| PWA-001 | Abrir la app en Chrome Android sobre HTTPS | El manifest es válido y el navegador ofrece instalar.                                       |
| PWA-002 | Instalar y abrir desde el icono            | Arranca en modo standalone con el icono correcto.                                           |
| PWA-003 | Primera carga con red                      | El service worker se registra y precarga solo activos estáticos.                            |
| PWA-004 | Inspeccionar Cache Storage                 | No contiene respuestas de /api ni de Supabase.                                              |
| PWA-005 | Navegar sin conexión                       | Se muestra la página estática «Sin conexión» con botón de reintento.                        |
| PWA-006 | Publicar una versión nueva                 | Aparece el aviso y la actualización solo se aplica al pulsar «Actualizar».                  |
| PWA-007 | Actualización durante la ruleta            | El aviso se aplaza hasta que termina el giro.                                               |
| PWA-008 | Usar la app en móvil, tablet y escritorio   | Ninguna vista (incluida administración) tiene scroll horizontal ni controles inaccesibles.  |
| PWA-009 | Navegar con teclado y lector de pantalla   | Saltar al contenido, foco visible, tablas con cabeceras y estados anunciados.               |

Criterios de aceptación de la fase:

- La app es instalable en Android sobre HTTPS y arranca en modo standalone.
- El service worker solo precarga activos estáticos; ninguna respuesta privada queda en Cache Storage.
- Sin conexión, una navegación muestra la página offline y no datos de la app.
- Una versión nueva nunca se aplica sola y el aviso se aplaza durante la ruleta.
- Todo el recorrido (participante y administración) es usable en móvil, tablet y escritorio.
- Las pruebas unitarias (`pnpm test`), el build (`pnpm build`), la verificación (`pnpm pwa:check`) y la suite PWA (`PWA_E2E=1`) pasan.
