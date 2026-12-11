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
