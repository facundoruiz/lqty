# 📋 ÍNDICE DE DOCUMENTACIÓN - SISTEMA DE STOCK

## 🏠 DOCUMENTACIÓN PRINCIPAL DEL PROYECTO

1. **[README.md](README.md)** ← QUÉ ES EL PROYECTO
   - Qué hace la web, con qué está hecha y cómo se arranca
2. **[CAMBIOS.md](CAMBIOS.md)** ← LÉEME PRIMERO si eres de negocio
   - Qué puede hacer la gente hoy, qué ha cambiado y qué queda pendiente, en lenguaje llano
3. **[BITACORA.md](BITACORA.md)** ← REGISTRO COMPLETO
   - Cada petición del dueño, lo que se decidió al atenderla y el porqué, con fecha
4. **Arrancar la web en local:** doble clic en **[arrancar.bat](arrancar.bat)** → abre `http://localhost:8080`
   - Para pararla: **[parar.bat](parar.bat)** · Para compilar sin publicar: **[compilar.bat](compilar.bat)** · Para publicar (pregunta antes de subir): **[publicar.bat](publicar.bat)**
5. **[DEPLOY.md](DEPLOY.md)** ← CÓMO PUBLICAR Y CSP
   - Compilar y desplegar tienda, panel y reglas
   - Verificación después del deploy
   - CSP en modo reporte y cómo pasarla a bloqueo

El resto de este índice documenta **el sistema de stock** (artículos, recetas y descuentos).

## 🚀 EMPEZAR AQUÍ

### Para Usuarios
1. **[GUIDE-STOCK-SYSTEM.md](GUIDE-STOCK-SYSTEM.md)** ← LEE PRIMERO (5 min)
   - Qué es el sistema
   - Cómo crear artículos
   - Cómo crear productos con receta
   - Cómo procesar órdenes
   - FAQ

### Para Testers
2. **[TESTING-CHECKLIST.md](TESTING-CHECKLIST.md)** ← EJECUTA TESTS (30 min)
   - 9 escenarios de prueba
   - Paso a paso detallado
   - Validaciones esperadas
   - Debugging guide

### Para Desarrolladores
3. **[FUNCTION-REFERENCE.md](FUNCTION-REFERENCE.md)** ← REFERENCIA TÉCNICA
   - Mapeo de todas las funciones
   - Ubicación en archivos
   - Parámetros entrada/salida
   - Ejemplos de uso
   - Flujo de datos

4. **[IMPLEMENTATION-COMPLETE.md](IMPLEMENTATION-COMPLETE.md)** ← VALIDACIÓN FINAL
   - Checklist de implementación
   - Validaciones de código
   - Métricas
   - Revisión de seguridad
   - Lista de comprobación previa a publicar

---

## 📁 ARCHIVOS DEL SISTEMA

### Core Logic
- **[src/js/services/stockService.js](src/js/services/stockService.js)** - 6 funciones principales
  ```
  ✅ calculateStockDeduction()
  ✅ validateStockAvailable()
  ✅ deductStockFromRecipe()
  ✅ revertStockDeduction()
  ✅ getLowStockArticles()
  ✅ isStockBelowMinimum()
  ```

### Admin Features
- **[src/js/admin-stock-alerts.js](src/js/admin-stock-alerts.js)** - Dashboard de alertas
- **[src/js/admin-blogs.js](src/js/admin-blogs.js)** - Editor de artículos (+ stock)
- **[src/js/admin-products.js](src/js/admin-products.js)** - Editor de productos (+ receta)
- **[src/js/admin-orders.js](src/js/admin-orders.js)** - Procesamiento de órdenes (+ descuento)

### UI/Styling
- **[src/admin.html](src/admin.html)** - Formularios y estructura
- **[src/styles/admin.css](src/styles/admin.css)** - Estilos de tablas y alertas

---

## ✅ ESTADO DEL PROYECTO

```
Funcionalidad:       ✅ Catálogo, blog, panel y área privada operativos
Compilación:         ✅ Sin errores (tienda, panel y área privada)
Pruebas manuales:    ✅ 9 escenarios definidos (TESTING-CHECKLIST.md)
Seguridad:           ✅ 30 puntos de riesgo cerrados (diciembre 2026; el detalle, en [BITACORA.md](BITACORA.md))
No comprobado:       ⏳ Panel y área privada con una sesión real abierta
Pendiente:           ⏳ Publicar los cambios; decisión sobre pedidos/reseñas sin registro
```

---

## 🎯 FLUJO RECOMENDADO

```
┌─────────────────────────────────────────┐
│ 1. LEE GUIDE-STOCK-SYSTEM.md (5 min)   │
│    └─ Entiende el sistema completo      │
├─────────────────────────────────────────┤
│ 2. EJECUTA TESTING-CHECKLIST.md (30 min)│
│    └─ Valida que funciona correctamente │
├─────────────────────────────────────────┤
│ 3. CONSULTA FUNCTION-REFERENCE.md        │
│    └─ Si necesitas entrar en detalles   │
├─────────────────────────────────────────┤
│ 4. REVISA IMPLEMENTATION-COMPLETE.md    │
│    └─ Validación final y security check │
├─────────────────────────────────────────┤
│ 5. LEE CAMBIOS.md Y BITACORA.md         │
│    └─ Qué cambió y por qué, en llano    │
└─────────────────────────────────────────┘
```

---

## 📊 RESUMEN RÁPIDO

### ¿Qué se implementó?

| Feature | Archivo | Estado |
|---------|---------|--------|
| **Artículos con Stock** | admin-blogs.js | ✅ Completo |
| **Productos con Receta** | admin-products.js | ✅ Completo |
| **Cálculo de Stock** | stockService.js | ✅ Completo |
| **Validación** | stockService.js | ✅ Completo |
| **Descuento en Órdenes** | admin-orders.js | ✅ Completo |
| **Dashboard de Alertas** | admin-stock-alerts.js | ✅ Completo |
| **Documentación** | 4 archivos .md | ✅ Completo |

### ¿Cuánto se agregó?

```
Código nuevo:          ~500 líneas
Archivos nuevos:       2 (stockService.js, admin-stock-alerts.js)
Archivos modificados:  6
Documentación:         4 archivos (25+ KB)
Tests definidos:       9 escenarios
```

---

## 🔗 NAVEGACIÓN RÁPIDA

### Por Tipo de Tarea

**Si eres usuario administrativo:**
→ [GUIDE-STOCK-SYSTEM.md](GUIDE-STOCK-SYSTEM.md)

**Si necesitas probar el sistema:**
→ [TESTING-CHECKLIST.md](TESTING-CHECKLIST.md)

**Si necesitas entender el código:**
→ [FUNCTION-REFERENCE.md](FUNCTION-REFERENCE.md)

**Si necesitas auditar la implementación:**
→ [IMPLEMENTATION-COMPLETE.md](IMPLEMENTATION-COMPLETE.md)

**Si necesitas ver qué pidió el dueño y qué se decidió:**
→ [BITACORA.md](BITACORA.md)

**Si necesitas ver los cambios en lenguaje de negocio:**
→ [CAMBIOS.md](CAMBIOS.md)

---

## ⚡ COMANDOS ÚTILES

### En la Consola del Navegador (F12)

```javascript
// Ver estado actual de receta
console.log(recipeState);

// Refrescar alertas de stock
document.querySelector('#btn-refresh-stock-alerts').click();

// Ver artículos con stock bajo
getLowStockArticles(db).then(console.log);

// Simular cálculo de descuento
calculateStockDeduction(product, 2);
```

---

## 🆘 SOLUCIÓN DE PROBLEMAS

### Problema: "No veo los campos de stock en artículos"
→ Actualiza la página (Ctrl+Shift+R) o limpia caché

### Problema: "El descuento no se aplica"
→ Verifica consola (F12) para errores
→ Consulta "Debugging" en [TESTING-CHECKLIST.md](TESTING-CHECKLIST.md)

### Problema: "¿Cómo reverto un descuento?"
→ Ver función `revertStockDeduction()` en [FUNCTION-REFERENCE.md](FUNCTION-REFERENCE.md)

### Problema: "Necesito ver cómo funciona internamente"
→ Lee [FUNCTION-REFERENCE.md](FUNCTION-REFERENCE.md) sección "Flujo de Datos"

---

## 📞 REFERENCIA RÁPIDA

| Pregunta | Respuesta | Ubicación |
|----------|-----------|-----------|
| ¿Cómo creo un artículo? | Con stock | [GUIDE](GUIDE-STOCK-SYSTEM.md#crear-artículo) |
| ¿Cómo agrego artículos a un producto? | Tabla dinámica | [GUIDE](GUIDE-STOCK-SYSTEM.md#crear-producto) |
| ¿Cómo proceso una orden? | Click "Confirmar" | [GUIDE](GUIDE-STOCK-SYSTEM.md#procesar-orden) |
| ¿Qué es cantidad_minima? | Umbral de alerta | [GUIDE](GUIDE-STOCK-SYSTEM.md#campos) |
| ¿Cómo veo alertas de stock bajo? | Dashboard "Alertas Stock" | [GUIDE](GUIDE-STOCK-SYSTEM.md#alertas) |
| ¿Funciona con datos antiguos? | Sí, backward compat | [IMPL](IMPLEMENTATION-COMPLETE.md#backward-compat) |
| ¿Cuál es el riesgo de race condition? | Bajo (<100 órdenes/min) | [IMPL](IMPLEMENTATION-COMPLETE.md#security) |
| ¿Qué pasa si el stock no es suficiente? | Orden rechazada | [FUNC](FUNCTION-REFERENCE.md#validación) |

---

## 🎓 CURVA DE APRENDIZAJE

```
Principiante (Sin experiencia)
  └─→ GUIDE-STOCK-SYSTEM.md (30 min)
      └─→ TESTING-CHECKLIST.md (30 min)
          └─→ ¡Listo!

Intermedio (Algunos conocimientos)
  └─→ FUNCTION-REFERENCE.md (20 min)
      └─→ TESTING-CHECKLIST.md (15 min)
          └─→ ¡Listo!

Avanzado (Desarrollador)
  └─→ FUNCTION-REFERENCE.md + IMPLEMENTATION-COMPLETE.md (15 min)
      └─→ Revisar código en src/js/
          └─→ ¡Integración en tus propios módulos!
```

---

## 🚀 PRÓXIMOS PASOS

1. **Ahora**: probar el panel con una sesión de administrador abierta — es lo único que falta por comprobar ([TESTING-CHECKLIST.md](TESTING-CHECKLIST.md)).
2. **Decisión del dueño**: publicar los cambios y decidir si se exige registro para pedidos y reseñas (ver [CAMBIOS.md](CAMBIOS.md)).
3. **Después**: historial de cambios y reportes (funciones previstas, aún no implementadas).

---

**Última actualización**: 7 de diciembre de 2026  
**Estado**: ✅ Índice corregido y al día. La seguridad de la web se revisó en diciembre de 2026 (resumen en [CAMBIOS.md](CAMBIOS.md)); **nada de eso está publicado todavía**.
