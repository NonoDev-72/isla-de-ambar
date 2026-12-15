# Seguridad

## Cómo avisar de una vulnerabilidad

Si encuentras un fallo que permita, por ejemplo, ver la mano de otra persona, hacer trampas desde el cliente, tumbar el servidor o ejecutar código, **no lo publiques en un issue**. Avisa en privado desde la pestaña *Security* del repositorio (*Report a vulnerability*), o escribe a quien mantiene el proyecto por su perfil de GitHub: [NonoDev-72](https://github.com/NonoDev-72).

Cuéntanos qué has hecho, qué esperabas y qué ha pasado. Responderemos en cuanto sea posible.

## Qué protege el servidor

- El servidor es la única autoridad: cada acción pasa por el motor de reglas y el cliente nunca es de fiar.
- Las vistas (`viewFor`) no revelan manos ajenas ni nada oculto.
- Hay límites de ritmo y de tamaño por conexión (ver `server/sockets.ts`).

El juego no pide cuentas ni contraseñas y no guarda datos personales: las salas viven en la memoria del proceso.
