# Documentación Técnica de Contratos

Esta carpeta contiene la documentación técnica detallada de cada contrato inteligente que compone el sistema de fundraising descentralizado con privacidad integrada. Cada documento proporciona análisis profundos de arquitectura, funcionalidad, casos de uso y consideraciones de implementación.

## Contratos Principales

### [ShareTokenEERC20](./ShareTokenEERC20.md)

El contrato ShareTokenEERC20 implementa tokens con balances completamente encriptados utilizando criptografía de curva elíptica. Este componente es el núcleo de la privacidad del sistema, permitiendo que los inversores mantengan y transfieran tokens de participación sin revelar públicamente sus holdings.

**Temas cubiertos:**
- Arquitectura del sistema de encriptación homomórfica
- Gestión de claves públicas y privadas
- Estructuras de balances encriptados (c1x, c1y, c2x, c2y)
- Proceso de minteo encriptado
- Transferencias con pruebas de conocimiento cero
- Fortalezas en protección de privacidad financiera
- Diagramas de flujo de operaciones críticas
- Casos de uso para protección de inversores

**Ideal para:** Desarrolladores que necesitan entender el sistema de encriptación, implementadores de interfaces de usuario que manejan claves y balances encriptados, y auditores evaluando garantías de privacidad.

### [Fundraising](./Fundraising.md)

El contrato Fundraising es el orquestador principal del sistema, gestionando múltiples campañas de recaudación simultáneas. Cada campaña acepta contribuciones en USDC y automáticamente despliega su propio token ShareTokenEERC20 para representar las participaciones de manera privada.

**Temas cubiertos:**
- Modelo de arquitectura de múltiples campañas
- Estructura de datos de campañas y sus campos
- Integración con tokens eERC20 de shares
- Flujo completo de contribuciones con encriptación
- Sistema de retiro de fondos para creadores
- Gestión de estado de campañas (activo/pausado)
- Funciones de consulta y visualización
- Privacidad de inversores vs. transparencia de campañas
- Diagramas de flujo de procesos end-to-end
- Casos de uso en real estate, equipamiento industrial y más

**Ideal para:** Creadores de proyectos que quieren lanzar campañas, desarrolladores integrando el sistema en aplicaciones frontend, y analistas evaluando el modelo de negocio.

### [MockUSDC](./MockUSDC.md)

MockUSDC es un token ERC20 de utilidad que replica las características de USDC real para facilitar desarrollo y testing. Incluye una función de mint abierta que elimina fricciones durante experimentación y pruebas.

**Temas cubiertos:**
- Propósito y justificación del token mock
- Compatibilidad con USDC de producción (6 decimales)
- Función de minteo abierto para testing
- Uso en el flujo de contribuciones
- Diagrama de flujo de interacciones
- Guía de migración a USDC real en producción
- Diferencias operacionales entre mock y producción
- Consideraciones de seguridad

**Ideal para:** Desarrolladores configurando ambientes de testing, usuarios de demos experimentando con el sistema, y equipos planificando migration a producción.

## Guía de Lectura Recomendada

### Para Entender el Sistema Completo

Si eres nuevo en el proyecto, te recomendamos seguir este orden de lectura:

1. **Comienza con el [README principal](../README.md)** del repositorio para obtener una visión general del proyecto, su propósito, y cómo instalar y ejecutar el sistema.

2. **Lee [MockUSDC](./MockUSDC.md)** para entender el token que se usa en contribuciones. Es el documento más corto y simple, proporcionando una base sólida.

3. **Continúa con [ShareTokenEERC20](./ShareTokenEERC20.md)** para comprender el componente de privacidad. Este es conceptualmente el más complejo pero crucial para entender la propuesta de valor única del sistema.

4. **Finaliza con [Fundraising](./Fundraising.md)** para ver cómo todos los componentes se integran en el flujo completo de campañas, contribuciones y gestión de fondos.

### Para Desarrolladores Frontend

Si estás construyendo una interfaz de usuario:

1. Comienza con [Fundraising](./Fundraising.md) para entender las operaciones principales que necesitas exponer a usuarios (crear campañas, contribuir, retirar fondos)

2. Lee la sección de "Guía de Uso" en el [README principal](../README.md) para ver ejemplos de código de las interacciones

3. Profundiza en [ShareTokenEERC20](./ShareTokenEERC20.md) para entender cómo manejar claves, encriptación y balances privados en tu cliente

### Para Auditores de Seguridad

Si estás realizando una auditoría:

1. Lee [ShareTokenEERC20](./ShareTokenEERC20.md) primero, con enfoque particular en las secciones de "Consideraciones de Implementación" y las limitaciones conocidas del sistema de encriptación

2. Revisa [Fundraising](./Fundraising.md) prestando atención a la sección de "Consideraciones de Seguridad" y los controles de acceso

3. Examina el código fuente en el directorio `contracts/` en paralelo con la documentación para verificar que el comportamiento descrito coincide con la implementación

### Para Inversores o Creadores de Proyectos

Si quieres usar el sistema sin necesariamente entender toda la implementación técnica:

1. Lee la sección "Visión del Proyecto" del [README principal](../README.md) para entender qué problema resuelve el sistema

2. Consulta la sección "Guía de Uso" del mismo README para instrucciones paso a paso

3. Opcionalmente, revisa las secciones de "Casos de Uso" en [Fundraising](./Fundraising.md) y [ShareTokenEERC20](./ShareTokenEERC20.md) para ver aplicaciones similares a tu situación

## Conceptos Clave Transversales

Ciertos conceptos aparecen en múltiples documentos y son fundamentales para el sistema:

### Privacidad mediante Encriptación Homomórfica

Todos los contratos están diseñados alrededor del principio de que los balances de tokens de shares deben permanecer privados. La encriptación homomórfica permite realizar operaciones aritméticas (suma, resta) sobre valores encriptados sin descifrarlos. Esto se explica en detalle en [ShareTokenEERC20](./ShareTokenEERC20.md).

### Claves Públicas y Privadas para Usuarios

Los inversores deben generar pares de claves específicamente para el sistema de encriptación (separadas de sus claves privadas de Ethereum). La clave pública se registra on-chain para que el sistema pueda encriptar valores para ese usuario. La clave privada permanece siempre en posesión del usuario y es necesaria para descifrar balances y crear transferencias. Ver [ShareTokenEERC20](./ShareTokenEERC20.md) para detalles.

### Ratio 1:1 entre USDC y Shares

El sistema utiliza una conversión directa donde cada USDC contribuido equivale a un share token. Esto simplifica la valoración y hace que el cálculo de participaciones sea transparente. Aunque los shares individuales están encriptados, el total recaudado de cada campaña es público, permitiendo calcular indirectamente el valor del share. Explicado en [Fundraising](./Fundraising.md).

### Pruebas de Conocimiento Cero (ZK Proofs)

Las transferencias de tokens encriptados requieren pruebas ZK que demuestran la validez de la operación sin revelar los valores específicos. Por ejemplo, prueban que el remitente tiene suficiente balance sin decir cuánto tiene exactamente. La implementación actual es simplificada; una versión de producción requeriría verificadores criptográficos completos. Ver [ShareTokenEERC20](./ShareTokenEERC20.md).

### Deployment Automático de Tokens por Campaña

Cuando se crea una nueva campaña, el contrato Fundraising automáticamente despliega una nueva instancia de ShareTokenEERC20 específica para esa campaña. Cada campaña tiene su propio token único con nombre y símbolo derivados del título de la campaña. Este modelo permite que campañas operen completamente independientes. Documentado en [Fundraising](./Fundraising.md).

## Diagramas y Visualizaciones

Cada documento incluye diagramas de flujo en formato Mermaid que ilustran los procesos clave:

- **ShareTokenEERC20**: Diagramas de registro de usuarios y minteo encriptado, más transferencias con pruebas ZK
- **Fundraising**: Diagrama del ciclo de vida completo de una campaña y flujo detallado de contribución con encriptación
- **MockUSDC**: Diagrama simple de minteo y uso en contribuciones

Estos diagramas pueden renderizarse en GitHub, en editores compatibles con Mermaid, o usando herramientas online como [Mermaid Live Editor](https://mermaid.live/).

## Deployment Actual

El sistema está actualmente desplegado en Avalanche Fuji Testnet (C-Chain). Las direcciones y transacciones específicas están documentadas en el [README principal](../README.md) en la sección "Deployment en Avalanche Fuji Testnet", incluyendo links directos a Snowtrace para cada contrato y transacción.

Este deployment de testnet incluye tres campañas de ejemplo:
- Edificio Comercial Centro
- Complejo Residencial Moderno  
- Local Comercial Estratégico

Estas campañas pueden usarse para experimentar con el sistema sin riesgo financiero.

## Información de Contacto y Contribuciones

Para preguntas específicas sobre la documentación, sugerencias de mejora, o reportar errores en la documentación:

- Abre un issue en el repositorio especificando qué documento y sección necesita clarificación
- Para contribuciones a la documentación, sigue el mismo estilo y nivel de detalle de los documentos existentes
- Mantén el lenguaje natural y técnico pero accesible, evitando jerga innecesaria

Para preguntas sobre el código o bugs en los contratos, consulta la sección "Contribuciones y Comunidad" del [README principal](../README.md).

## Actualizaciones y Mantenimiento

Esta documentación refleja el estado actual del proyecto. A medida que se implementen nuevas características o se realicen cambios en los contratos, la documentación se actualizará correspondientemente. Siempre verifica que estás consultando la versión más reciente de la documentación que corresponde a la versión del código que estás usando.

Los cambios significativos en arquitectura o funcionalidad se reflejarán en actualizaciones de estos documentos, manteniendo el historial en el sistema de control de versiones Git.

---

**Última actualización**: Octubre 2025  
**Versión del proyecto**: 1.0.0  
**Contratos documentados**: ShareTokenEERC20, Fundraising, MockUSDC

