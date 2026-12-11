# 4. USE CASES

## UC-01. Crear un evento

**Actor:** Administrador.

**Precondiciones:** El administrador ha iniciado sesión.

**Flujo principal:**

1. Accede al módulo de eventos.
2. Selecciona crear evento.
3. Introduce nombre, año, fecha y presupuesto.
4. Guarda los datos.
5. El sistema registra el evento en estado de preparación.

**Resultado:** El evento queda disponible para su configuración.

## UC-02. Administrar familias

**Actor:** Administrador.

**Flujo principal:**

1. Accede al módulo de familias.
2. Consulta las familias existentes.
3. Crea una familia o modifica una existente.
4. Puede modificar su composición.
5. Guarda los cambios.

**Resultado:** La información familiar queda actualizada sin alterar las inscripciones históricas.

## UC-03. Registrar un participante

**Actor:** Administrador.

**Flujo principal:**

1. Selecciona un evento.
2. Registra o selecciona una cuenta de participante.
3. Introduce los datos necesarios.
4. Asigna una familia.
5. Define la categoría de género correspondiente al evento.
6. Confirma la inscripción.

**Resultado:** El participante queda inscrito en el evento.

## UC-04. Restablecer una contraseña familiar

**Actor:** Administrador.

**Flujo principal:**

1. Selecciona una familia.
2. Inicia el procedimiento de restablecimiento.
3. Define una nueva contraseña.
4. El sistema actualiza la credencial familiar.
5. Los integrantes utilizan la nueva contraseña en sus siguientes autenticaciones.

**Resultado:** La credencial familiar queda actualizada.

## UC-05. Ejecutar el sorteo

**Actor:** Cualquiera de los tres administradores.

**Precondiciones:**

- El evento existe.
- Los participantes están inscritos.
- No existe una ejecución incompatible en curso.

**Flujo principal:**

1. El administrador solicita ejecutar el sorteo.
2. El backend valida el estado del evento.
3. El sistema verifica las condiciones de participación.
4. Se calcula una asignación completa.
5. Se validan todas las restricciones.
6. Se registra una nueva ejecución.
7. Se almacenan las asignaciones.
8. Se generan y almacenan los tiempos de presentación.
9. La ejecución queda disponible para iniciar las revelaciones.
10. Se emite una señal de inicio a los clientes conectados.

**Resultado:** El sorteo queda procesado y listo para su presentación visual.

## UC-06. Visualizar la ruleta individual

**Actor:** Participante.

**Flujo principal:**

1. El participante inicia sesión.
2. Accede al evento vigente.
3. El sistema consulta su estado de presentación.
4. Recibe la señal de inicio o recupera el estado existente.
5. Visualiza su ruleta individual.
6. Al finalizar, consulta su resultado autorizado.

**Resultado:** El participante descubre a quién debe regalar.

## UC-07. Repetir el sorteo

**Actor:** Administrador.

**Flujo principal:**

1. El administrador solicita una nueva ejecución.
2. El sistema valida la solicitud.
3. La ejecución anterior deja de ser la vigente.
4. Se conserva su historial.
5. Se calcula y almacena una nueva asignación.
6. Se inicia un nuevo proceso de revelación.

**Resultado:** Existe una nueva ejecución vigente.

**Consideración:** Antes de permitir una repetición, el sistema deberá advertir que las asignaciones anteriores pueden haber sido reveladas y que los participantes podrían conocer resultados que ya no serán válidos.

## UC-08. Consultar el historial

**Actor:** Administrador.

**Flujo principal:**

1. Accede al evento.
2. Consulta las ejecuciones registradas.
3. Selecciona una ejecución.
4. Visualiza sus metadatos y estado.

**Resultado:** Se conserva la trazabilidad de las ejecuciones.

---
