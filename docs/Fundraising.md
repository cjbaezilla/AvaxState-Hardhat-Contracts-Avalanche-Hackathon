# Fundraising

## Introducción

El contrato Fundraising constituye el núcleo operacional del sistema de crowdfunding descentralizado con privacidad integrada. Este contrato orquesta la creación y gestión de múltiples campañas de recaudación simultáneas, donde cada campaña emite su propio token eERC20 de participación que mantiene los balances de los inversores completamente encriptados.

La arquitectura permite que creadores de proyectos lancen campañas de fundraising que aceptan contribuciones en USDC, mientras que los inversores reciben tokens de participación (shares) en una proporción exacta de 1:1. La innovación crítica radica en que estos shares están representados por tokens encriptados, lo que significa que ningún observador externo puede determinar cuánto ha invertido cada participante.

Este diseño aborda una limitación fundamental de las plataformas de crowdfunding tradicionales en blockchain, donde la transparencia total puede ser contraproducente. Inversores institucionales, individuos de alto patrimonio, o simplemente personas que valoran su privacidad financiera, pueden participar sin preocuparse por exponer públicamente el tamaño de sus inversiones.

## Arquitectura del Sistema

### Modelo de Campañas Múltiples

El contrato implementa un sistema escalable donde un único despliegue puede gestionar un número ilimitado de campañas independientes. Cada campaña opera de manera autónoma con su propio:

- Token de shares único (instancia de ShareTokenEERC20)
- Meta de recaudación específica
- ROI proyectado
- Estado activo/pausado independiente
- Pool de fondos separado

Esta arquitectura permite que la plataforma funcione como un marketplace de oportunidades de inversión, donde múltiples proyectos pueden coexistir y competir por capital sin interferir entre sí.

### Estructura de Campaña

Cada campaña almacena información completa sobre el proyecto y su estado actual:

```solidity
struct Campaign {
    string title;              // Título descriptivo del proyecto
    string imageLink;          // URL de la imagen representativa
    string description;        // Descripción detallada del proyecto
    string placeAddress;       // Ubicación física o descripción del activo
    uint256 totalAmount;       // Meta de recaudación en USDC (6 decimales)
    address creator;           // Dirección del creador/beneficiario
    uint256 roi;               // Retorno esperado en basis points (1500 = 15%)
    uint256 availableTokens;   // Cantidad máxima de shares disponibles
    bool active;               // Estado operacional de la campaña
    address shareToken;        // Contrato del token eERC20 específico
    uint256 totalRaised;       // Total recaudado hasta el momento
}
```

La inclusión del campo `placeAddress` refleja que muchas campañas están vinculadas a activos del mundo real (bienes raíces, equipamiento, etc.), proporcionando un ancla física a la inversión digital.

### Relación con ShareTokenEERC20

Cuando se crea una nueva campaña, el contrato automáticamente despliega una nueva instancia de ShareTokenEERC20 específicamente para esa campaña. El nombre y símbolo del token se generan dinámicamente incorporando el título de la campaña y su ID, creando identificadores únicos y descriptivos.

El contrato Fundraising se establece como el minter autorizado del token recién creado, permitiéndole emitir shares encriptados cuando los inversores realizan contribuciones. Esta delegación de autoridad está estrictamente controlada y ninguna otra entidad puede crear tokens adicionales.

## Funcionalidades Principales

### Creación de Campañas

Los propietarios del contrato pueden crear nuevas campañas especificando todos los parámetros relevantes del proyecto:

```solidity
function createCampaign(
    string memory title,
    string memory imageLink,
    string memory description,
    string memory placeAddress,
    uint256 totalAmount,
    uint256 roi,
    uint256 availableTokens
) external onlyOwner returns (uint256)
```

El proceso de creación realiza varias operaciones atómicas:

1. Valida que los parámetros cumplan requisitos mínimos
2. Incrementa el contador de campañas y asigna ID único
3. Despliega nuevo contrato ShareTokenEERC20 con nombre personalizado
4. Se establece como minter del nuevo token
5. Almacena toda la información de la campaña
6. Emite evento CampaignCreated con detalles completos

La restricción a `onlyOwner` permite un control de calidad centralizado sobre qué proyectos pueden utilizar la plataforma, aunque este diseño podría modificarse para permitir creación permisionless con mecanismos de curación alternativos.

### Sistema de Contribuciones

El corazón del sistema es el mecanismo de contribución que permite a inversores comprometer USDC a cambio de shares encriptados:

```solidity
function contribute(
    uint256 campaignId,
    uint256 amount,
    uint256 c1x,
    uint256 c1y,
    uint256 c2x,
    uint256 c2y
) external nonReentrant
```

El flujo de una contribución involucra múltiples pasos coordinados:

1. **Validación**: Verifica que la campaña existe, está activa, y puede aceptar el monto propuesto sin exceder su meta
2. **Verificación de Fondos**: Confirma que el inversor posee suficiente USDC y ha aprobado el allowance necesario
3. **Transferencia de USDC**: Mueve los fondos desde la billetera del inversor al contrato
4. **Cálculo de Shares**: Determina cuántos shares corresponden (actualmente 1:1 con USDC)
5. **Actualización de Estado**: Incrementa contadores de recaudación y tracking por usuario
6. **Minteo Encriptado**: Llama al token de la campaña para mintear shares encriptados al inversor

La inclusión de las coordenadas de encriptación (c1x, c1y, c2x, c2y) en los parámetros es crucial. Estas coordenadas representan el balance encriptado que el inversor recibirá. El proceso de generar estas coordenadas ocurre en el cliente usando la clave pública del inversor, y el contrato simplemente las almacena sin conocer el valor real que representan.

### Retiro de Fondos

Los creadores de campañas pueden retirar los fondos recaudados en cualquier momento:

```solidity
function withdrawFunds(uint256 campaignId) external nonReentrant
```

Este mecanismo transfiere todo el USDC recaudado de la campaña al creador y resetea el contador de fondos disponibles. Notablemente, el retiro de fondos no afecta los tokens de shares que ya fueron emitidos a los inversores. Estos tokens representan participación en el proyecto y sus rendimientos futuros, no un reclamo sobre el USDC inicial.

El uso del modificador `nonReentrant` en contribuciones y retiros previene ataques de reentrancy que podrían intentar drenar fondos del contrato mediante llamadas recursivas.

### Gestión de Estado de Campañas

Los creadores pueden pausar y reactivar sus campañas según necesiten:

```solidity
function toggleCampaignStatus(uint256 campaignId) external
```

Pausar una campaña previene nuevas contribuciones sin afectar a los shares ya emitidos ni a la capacidad del creador de retirar fondos. Esto es útil para gestionar el flujo de capital según las necesidades del proyecto o para cerrar temporalmente una campaña que está cerca de alcanzar su meta.

### Funciones de Consulta

El contrato proporciona múltiples vistas para que aplicaciones frontend y usuarios consulten información:

- `getCampaign(campaignId)`: Retorna todos los detalles de una campaña específica
- `getUserShares(user, campaignId)`: Consulta el registro no encriptado de shares (para referencia)
- `getUserContribution(user, campaignId)`: Obtiene el total contribuido por un usuario en USDC
- `getActiveCampaigns()`: Lista IDs de todas las campañas actualmente operativas
- `getCampaignsByCreator(creator)`: Encuentra todas las campañas de un creador específico

Estas funciones permiten construir interfaces de usuario ricas sin necesidad de indexar eventos externamente, aunque para aplicaciones de alto rendimiento se recomienda utilizar The Graph u otros servicios de indexación.

## Fortalezas en Privacidad

### Privacidad de Inversores Individuales

La fortaleza más significativa del sistema es que, aunque el total recaudado por una campaña es público, la distribución de ese capital entre inversores permanece completamente privada. Un observador puede ver que una campaña ha recaudado, por ejemplo, $500,000 USDC, pero no puede determinar:

- Quiénes son los inversores individuales (las direcciones son visibles pero no los montos)
- Cuánto ha invertido cada dirección
- Qué porcentaje del total representa cada inversor
- Cómo se distribuye la propiedad entre inversores grandes y pequeños

Esta privacidad es posible porque aunque el contrato mantiene un registro interno de `userShares` y `userContributions` con fines de tracking y auditoría, los tokens reales que confieren derechos de propiedad son los eERC20 encriptados, cuyos balances son indescifra bles sin la clave privada del poseedor.

### Protección Contra Análisis de Patrones

En sistemas de fundraising transparentes, analistas pueden rastrear el comportamiento de inversores exitosos y replicar sus estrategias, o pueden identificar proyectos que atraen capital institucional significativo. Con balances encriptados, estos análisis se vuelven imposibles, nivelando el campo de juego entre inversores sofisticados y minoristas.

### Privacidad Compatible con Rendición de Cuentas

Crucialmente, la privacidad del sistema no impide la rendición de cuentas. El creador de la campaña puede ver cuánto capital total ha recaudado y puede distribuir retornos proporcionalmente a todos los holders de tokens de shares. Los inversores pueden probar su participación a auditores o autoridades regulatorias revelando selectivamente sus claves de descifrado, sin hacer esta información pública para todo el mundo.

### Reducción de Riesgos de Seguridad

Cuando los balances son públicos, los holders grandes se convierten en objetivos evidentes para ataques de phishing, ingeniería social, o coerción física. Al mantener los holdings privados, se reduce significativamente el riesgo de que inversores sean targeted basándose en el tamaño conocido de sus posiciones.

## Flujo Completo de una Campaña

```mermaid
sequenceDiagram
    participant Creador
    participant Fundraising
    participant ShareToken
    participant Inversor1
    participant Inversor2
    
    Creador->>Fundraising: createCampaign(params)
    Fundraising->>Fundraising: Asigna campaignId
    Fundraising->>ShareToken: new ShareTokenEERC20(name, symbol)
    ShareToken-->>Fundraising: Dirección del token
    Fundraising->>ShareToken: setMinter(address(this))
    Fundraising->>Fundraising: Almacena Campaign
    Fundraising-->>Creador: campaignId, evento CampaignCreated
    
    Note over Inversor1,Inversor2: Múltiples inversores contribuyen
    
    Inversor1->>Inversor1: Genera coordenadas encriptadas
    Inversor1->>Fundraising: contribute(campaignId, 100000, c1x, c1y, c2x, c2y)
    Fundraising->>Fundraising: Valida campaña activa
    Fundraising->>Fundraising: Verifica balance y allowance USDC
    Fundraising->>Fundraising: transferFrom USDC del inversor
    Fundraising->>Fundraising: Actualiza totalRaised
    Fundraising->>ShareToken: mintEncrypted(inversor1, c1x, c1y, c2x, c2y)
    ShareToken->>ShareToken: Almacena balance encriptado
    ShareToken-->>Inversor1: Evento EncryptedMint
    Fundraising-->>Inversor1: Evento ContributionMade
    
    Inversor2->>Inversor2: Genera coordenadas encriptadas
    Inversor2->>Fundraising: contribute(campaignId, 250000, c1x, c1y, c2x, c2y)
    Fundraising->>Fundraising: Procesa contribución
    Fundraising->>ShareToken: mintEncrypted(inversor2, ...)
    ShareToken-->>Inversor2: Tokens encriptados
    
    Note over Fundraising: Campaña alcanza meta
    
    Creador->>Fundraising: withdrawFunds(campaignId)
    Fundraising->>Fundraising: Verifica que caller sea creator
    Fundraising->>Fundraising: Obtiene totalRaised
    Fundraising->>Fundraising: Resetea totalRaised a 0
    Fundraising->>Creador: Transfiere USDC
    Fundraising-->>Creador: Evento FundsWithdrawn
    
    Note over Creador: Creador desarrolla proyecto con fondos
    Note over Inversor1,Inversor2: Inversores mantienen shares encriptados
```

## Flujo de Contribución con Encriptación

```mermaid
flowchart TD
    A[Inversor decide contribuir] --> B[Verifica que tenga clave pública registrada]
    B --> C{¿Registrado?}
    C -->|No| D[Registra clave pública en ShareToken]
    C -->|Sí| E[Continúa]
    D --> E
    
    E --> F[Selecciona campaña y monto en USDC]
    F --> G[Cliente encripta monto con clave pública del usuario]
    G --> H[Genera coordenadas c1x, c1y, c2x, c2y]
    
    H --> I[Aprueba allowance de USDC al contrato Fundraising]
    I --> J[Llama contribute con monto y coordenadas]
    
    J --> K{Validaciones en Fundraising}
    K --> L[¿Campaña existe y activa?]
    K --> M[¿Monto > 0?]
    K --> N[¿No excede meta?]
    K --> O[¿Balance USDC suficiente?]
    K --> P[¿Allowance suficiente?]
    
    L --> Q{Todas válidas}
    M --> Q
    N --> Q
    O --> Q
    P --> Q
    
    Q -->|No| R[Revierte transacción]
    Q -->|Sí| S[TransferFrom USDC al contrato]
    
    S --> T[Calcula shares ratio 1:1]
    T --> U[Actualiza totalRaised de campaña]
    U --> V[Actualiza userContributions mapping]
    V --> W[Actualiza userShares mapping]
    
    W --> X[Llama mintEncrypted en ShareToken]
    X --> Y[ShareToken almacena balance encriptado]
    Y --> Z[Emite evento EncryptedMint]
    Z --> AA[Emite evento ContributionMade]
    
    AA --> AB[Inversor posee shares - balance es privado]
    AB --> AC{Observadores externos}
    AC --> AD[Ven que hubo contribución]
    AC --> AE[NO pueden ver monto]
    AC --> AF[NO pueden ver balance del inversor]
```

## Integración con Ecosistema DeFi

### Token USDC como Moneda Base

El sistema utiliza USDC como la moneda de contribución, proporcionando estabilidad de precio y facilitando la integración con el ecosistema DeFi más amplio. Los inversores no están expuestos a volatilidad de criptomonedas durante el proceso de fundraising, y los creadores reciben un activo estable que pueden convertir fácilmente a moneda fiat o usar en otros protocolos.

Para entornos de testing y desarrollo, se utiliza MockUSDC, un token ERC20 que replica la funcionalidad de USDC real incluyendo el uso de 6 decimales (en lugar de los 18 estándar en Ethereum).

### Composabilidad con Otros Protocolos

Los tokens de shares, aunque encriptados, siguen siendo contratos inteligentes que pueden interactuar con otros protocolos. Potencialmente, estos tokens podrían:

- Usarse como colateral en protocolos de lending (aunque el prestamista no conocería el monto exacto)
- Negociarse en exchanges descentralizados especializados en activos privados
- Envolverse en tokens derivados con características adicionales
- Integrarse en DAOs donde los derechos de voto sean proporcionales a holdings privados

### Puentes con Finanzas Tradicionales

El campo `placeAddress` y la estructura de información detallada de cada campaña facilitan la vinculación con activos del mundo real. Los tokens de shares podrían representar propiedad fraccional en:

- Propiedades inmobiliarias
- Equipamiento industrial
- Bonos privados
- Facturas comerciales
- Créditos de carbono
- Obras de arte o coleccionables

Esta conexión con activos tangibles, combinada con la privacidad de los holdings, crea un puente único entre finanzas tradicionales y DeFi.

## Consideraciones de Seguridad

### Control de Acceso

El contrato implementa varios niveles de control de acceso:

- Solo el owner puede crear nuevas campañas
- Solo el creador de una campaña puede retirar sus fondos
- Solo el creador puede pausar/reactivar su campaña
- Solo el contrato Fundraising puede mintear tokens de shares

Estos controles previenen manipulación no autorizada mientras mantienen la descentralización donde importa: en la custodia de los tokens de shares, que pertenecen completamente a los inversores.

### Protección contra Reentrancy

Las funciones críticas que mueven fondos (`contribute` y `withdrawFunds`) utilizan el modificador `nonReentrant` de OpenZeppelin, previniendo ataques donde un contrato malicioso intenta llamar recursivamente a estas funciones para drenar fondos.

### Gestión de Supply de Tokens

El contrato rastrea cuidadosamente que el número total de shares emitidos no exceda el `availableTokens` especificado al crear la campaña. Esto previene inflación no controlada de tokens y asegura que el creador de la campaña ha establecido límites claros sobre cuánta dilución de propiedad está dispuesto a aceptar.

### Inmutabilidad de Parámetros Críticos

Una vez creada una campaña, parámetros como la meta de recaudación, ROI proyectado, y dirección del token de shares no pueden modificarse. Esto protege a los inversores de cambios unilaterales en los términos después de haber comprometido capital.

## Casos de Uso y Aplicaciones

### Real Estate Tokenizado

Un desarrollador inmobiliario puede crear una campaña para financiar la construcción de un edificio comercial. Inversores contribuyen USDC y reciben shares encriptados proporcionales a su inversión. Cuando el edificio genere rentas, el desarrollador puede distribuir retornos a todos los holders de tokens sin que los vecinos, competidores, o el público general conozcan la estructura de propiedad.

### Financiamiento de Equipamiento

Una empresa manufacturera necesita capital para adquirir maquinaria nueva. Crea una campaña especificando el equipamiento, su costo, y el ROI esperado basado en aumento de productividad. Inversores institucionales y minoristas pueden participar sin revelar sus posiciones, y la empresa puede gestionar una base de accionistas diversa sin las complejidades administrativas de un sistema tradicional.

### Mercados Emergentes

En economías con inestabilidad política o restricciones de capital, la capacidad de invertir en proyectos locales mientras se mantiene privacidad puede ser crucial. Los inversores pueden apoyar desarrollo económico sin exponerse a riesgos políticos asociados con la visibilidad de sus inversiones.

### Financiamiento Comunitario Privado

Comunidades locales pueden recaudar fondos para proyectos de infraestructura, desarrollo sostenible, o iniciativas sociales. La privacidad permite que miembros adinerados de la comunidad contribuyan generosamente sin crear tensiones sociales o expectativas incómodas sobre futuras donaciones.

## Conclusión

El contrato Fundraising demuestra cómo la privacidad y la descentralización pueden coexistir productivamente en aplicaciones financieras. Al orquestar la integración entre contribuciones en USDC y emisión de tokens encriptados, el sistema crea un marketplace de capital donde los inversores mantienen control y privacidad sobre su información financiera.

La arquitectura multicompaña escalable permite que múltiples proyectos busquen financiamiento simultáneamente, mientras que la tokenización de participaciones mediante eERC20 facilita liquidez secundaria eventual y composabilidad con otros protocolos DeFi. Para creadores de proyectos, el sistema ofrece acceso a pools de capital global sin las barreras y costos de fundraising tradicional. Para inversores, ofrece exposición a oportunidades diversas con protección de privacidad institucional.

La implementación exitosa de este sistema podría sentar precedentes para una nueva generación de aplicaciones financieras descentralizadas que respetan la privacidad sin sacrificar la confianza y verificabilidad que hacen valiosa a la tecnología blockchain.

