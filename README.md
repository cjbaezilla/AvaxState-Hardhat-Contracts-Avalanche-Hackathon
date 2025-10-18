# Sistema de Fundraising Descentralizado con Privacidad

Un sistema de crowdfunding blockchain que integra criptografía de curva elíptica para mantener los balances de los inversores completamente privados mientras preserva la transparencia de las campañas. Los usuarios contribuyen con USDC y reciben tokens eERC20 (encrypted ERC20) que representan participaciones sin revelar públicamente el tamaño de sus inversiones.

## Visión del Proyecto

Las plataformas de crowdfunding tradicionales en blockchain enfrentan una tensión fundamental entre transparencia y privacidad. Mientras que la naturaleza pública de las blockchains proporciona auditabilidad y confianza, también expone información financiera sensible que muchos participantes preferirían mantener privada.

Este proyecto resuelve esta tensión implementando tokens eERC20 que utilizan encriptación homomórfica. Los inversores pueden contribuir a campañas de fundraising y recibir shares tokenizados cuyos balances permanecen encriptados en la blockchain. Los observadores externos pueden ver que las transacciones ocurren y cuánto capital total ha recaudado una campaña, pero no pueden determinar cuánto ha invertido cada participante individual.

Esta arquitectura habilita casos de uso que previamente eran incompatibles con blockchain pública:

- Inversores institucionales que necesitan mantener estrategias confidenciales
- Individuos de alto patrimonio que valoran privacidad por seguridad
- Participación en economías con restricciones políticas o de capital
- Protección contra análisis de patrones y front-running
- Reducción de presión social relacionada con tamaño de inversiones

Al mismo tiempo, el sistema mantiene las ventajas fundamentales de blockchain: ejecución de contratos sin intermediarios, custodia descentralizada de activos, auditabilidad selectiva mediante revelación de claves, y composabilidad con otros protocolos DeFi.

## Arquitectura Técnica

### Componentes del Sistema

El proyecto consta de tres contratos inteligentes principales que trabajan coordinadamente:

**ShareTokenEERC20**: Implementa tokens con balances encriptados usando coordenadas de curva elíptica. Cada balance se representa mediante cuatro valores uint256 que corresponden a dos puntos en la curva (c1x, c1y, c2x, c2y). Los usuarios registran claves públicas y reciben tokens encriptados específicamente para sus claves, garantizando que solo ellos pueden descifrar sus balances.

**Fundraising**: Contrato principal que gestiona múltiples campañas de recaudación simultáneas. Cada campaña especifica una meta de recaudación en USDC, ROI proyectado, y automáticamente despliega su propio token ShareTokenEERC20. Cuando inversores contribuyen USDC, el contrato mintea shares encriptados en proporción 1:1, actualiza el total recaudado, y permite a los creadores retirar fondos.

**MockUSDC**: Token ERC20 de prueba que replica USDC con 6 decimales. Incluye una función de mint abierta para facilitar testing y desarrollo. En producción, este token sería reemplazado por USDC auténtico.

### Flujo de Información

```
[Creador] → Crea Campaña → [Fundraising]
                                 ↓
                    Despliega → [ShareTokenEERC20]
                                 ↓
[Inversor] → Registra Clave Pública → [ShareTokenEERC20]
         ↓
    Contribuye USDC → [Fundraising]
                           ↓
                Transfiere USDC del Inversor
                           ↓
           Mintea Shares Encriptados → [ShareTokenEERC20]
                           ↓
                [Inversor posee shares privados]
```

### Tecnologías de Privacidad

El sistema utiliza criptografía de curva elíptica con propiedades homomórficas, permitiendo operaciones aritméticas sobre valores encriptados. Específicamente:

**Encriptación ElGamal sobre Curva Elíptica**: Cada valor se encripta usando la clave pública del destinatario, produciendo dos puntos en la curva que representan el cifrado. Solo el poseedor de la clave privada correspondiente puede descifrar el valor real.

**Homomorfismo Aditivo**: Los balances encriptados pueden sumarse directamente sin descifrar, facilitando operaciones como transferencias donde el balance del remitente disminuye y el del receptor aumenta, todo en forma cifrada.

**Pruebas de Conocimiento Cero**: Las transferencias requieren pruebas ZK que demuestran la validez de la operación (por ejemplo, que el remitente tiene suficiente balance) sin revelar los valores específicos involucrados.

Este enfoque representa un avance significativo sobre soluciones de privacidad basadas en mixers o sistemas de notas comprometidas, proporcionando privacidad nativa a nivel de token mientras mantiene un modelo mental similar al ERC20 familiar.

## Instalación y Configuración

### Requisitos Previos

El proyecto requiere un ambiente de desarrollo Node.js con las siguientes herramientas:

- Node.js v18 o superior
- npm v9 o superior
- Git para clonar el repositorio

Opcionalmente, para interactuar con deployments en testnet o mainnet:

- Metamask u otra wallet compatible con WalletConnect
- Fondos de testnet (AVAX en Fuji para este deployment)

### Instalación de Dependencias

Clone el repositorio y instale las dependencias:

```bash
git clone <repository-url>
cd condor_eerc20_hardhat
npm install
```

Las dependencias principales incluyen:

- **Hardhat**: Framework de desarrollo para Ethereum y redes compatibles
- **OpenZeppelin Contracts v5.4.0**: Implementaciones auditadas de estándares y utilidades
- **Ethers.js v6**: Biblioteca para interactuar con contratos desde JavaScript
- **Chai**: Framework de testing con matchers especializados para contratos

### Configuración de Red

El archivo `hardhat.config.js` debe configurarse con las credenciales apropiadas para los deployments. Para interactuar con el deployment existente en Fuji, configure:

```javascript
networks: {
  fuji: {
    url: 'https://api.avax-test.network/ext/bc/C/rpc',
    chainId: 43113,
    accounts: [PRIVATE_KEY] // No commitear claves privadas al repositorio
  }
}
```

Se recomienda usar variables de ambiente para claves sensibles:

```bash
# .env (agregado a .gitignore)
PRIVATE_KEY=your_private_key_here
SNOWTRACE_API_KEY=your_api_key_for_verification
```

## Compilación y Testing

### Compilar Contratos

Compile todos los contratos Solidity a bytecode:

```bash
npm run compile
```

Esto genera artefactos en el directorio `artifacts/` que incluyen el ABI y bytecode necesarios para deployment e interacción.

### Ejecutar Tests

El proyecto incluye suite de tests que verifican funcionalidad y casos edge:

```bash
npm test
```

Los tests cubren:

- Creación correcta de campañas con parámetros válidos
- Proceso completo de contribución con transferencias USDC
- Minteo de tokens encriptados a inversores registrados
- Retiro de fondos por creadores autorizados
- Prevención de contribuciones que exceden metas
- Gestión de estado activo/pausado de campañas
- Validaciones de control de acceso

Para testing con coverage de código:

```bash
npx hardhat coverage
```

### Desplegar Localmente

Inicie una red local de Hardhat y despliegue los contratos:

```bash
# Terminal 1: Iniciar nodo local
npx hardhat node

# Terminal 2: Desplegar a red local
npx hardhat run scripts/deploy.js --network localhost
```

Esto proporciona un ambiente controlado con 20 cuentas pre-financiadas para testing interactivo.

## Deployment en Avalanche Fuji Testnet

El sistema está actualmente desplegado y operacional en Avalanche Fuji C-Chain, una red de pruebas compatible con EVM que replica las condiciones de Avalanche mainnet.

### Contratos Desplegados

**MockUSDC**
- Dirección: [`0x36E67D637bE0c334841faEe09D78e13258EB2DAa`](https://testnet.snowtrace.io/address/0x36E67D637bE0c334841faEe09D78e13258EB2DAa)
- Transacción de Deploy: [`0x1088fdd242b98a774585fe119d7dac3fb78ab00b080e8cda34a9ec007c5b5131`](https://testnet.snowtrace.io/tx/0x1088fdd242b98a774585fe119d7dac3fb78ab00b080e8cda34a9ec007c5b5131)
- Descripción: Token de prueba con función de mint abierta, 10,000 mUSDC inicialmente creados

**Fundraising**
- Dirección: [`0xD48eb3b8f4a95de26dA4691C6A773609Edcf2a14`](https://testnet.snowtrace.io/address/0xD48eb3b8f4a95de26dA4691C6A773609Edcf2a14)
- Transacción de Deploy: [`0x3c6c9ab2b62da973b54f7a24c4529d2475d12902d9a8623b1b6b17688d95c678`](https://testnet.snowtrace.io/tx/0x3c6c9ab2b62da973b54f7a24c4529d2475d12902d9a8623b1b6b17688d95c678)
- Descripción: Contrato principal de gestión de campañas con 3 campañas de ejemplo creadas

### Campañas de Ejemplo

El deployment incluye tres campañas precreadas para demostración:

**Campaña 1: Edificio Comercial Centro**
- Transacción de Creación: [`0x11c163c8a034f8ab03a250ffa56cd4fb8b8fc3207553187df1a020ba5b99a2ed`](https://testnet.snowtrace.io/tx/0x11c163c8a034f8ab03a250ffa56cd4fb8b8fc3207553187df1a020ba5b99a2ed)
- Token de Shares: Desplegado automáticamente durante la creación

**Campaña 2: Complejo Residencial Moderno**
- Transacción de Creación: [`0xb98af9c03400f3b62f0699b2e2839630318d9b2950103f75c6322defa0f52caa`](https://testnet.snowtrace.io/tx/0xb98af9c03400f3b62f0699b2e2839630318d9b2950103f75c6322defa0f52caa)
- Token de Shares: Desplegado automáticamente durante la creación

**Campaña 3: Local Comercial Estratégico**
- Transacción de Creación: [`0x61d1ce8747971b38c354b6b8edf6b71c5cad6676731692de40d8380aa5f57f9e`](https://testnet.snowtrace.io/tx/0x61d1ce8747971b38c354b6b8edf6b71c5cad6676731692de40d8380aa5f57f9e)
- Token de Shares: Desplegado automáticamente durante la creación

### Verificación en Snowtrace

Todos los contratos pueden inspeccionarse en Snowtrace (el explorador de bloques de Avalanche). Las direcciones enlazadas arriba permiten visualizar:

- Código fuente del contrato (si fue verificado)
- Todas las transacciones históricas
- Balances actuales de tokens
- Eventos emitidos
- Llamadas a funciones internas

Para verificar contratos programáticamente:

```bash
npx hardhat verify --network fuji <contract-address> <constructor-args>
```

## Guía de Uso

### Para Creadores de Campañas

Los propietarios del contrato pueden crear nuevas campañas de fundraising:

```javascript
const fundraising = await ethers.getContractAt("Fundraising", FUNDRAISING_ADDRESS);

const tx = await fundraising.createCampaign(
  "Proyecto de Ejemplo",                    // Título
  "https://example.com/image.jpg",          // Imagen
  "Descripción detallada del proyecto...",  // Descripción
  "Av. Principal 123, Ciudad",              // Ubicación
  ethers.parseUnits("1000000", 6),          // Meta: $1,000,000 USDC
  1500,                                     // ROI: 15% (en basis points)
  ethers.parseUnits("1000000", 6)           // 1M shares disponibles
);

const receipt = await tx.wait();
const campaignId = receipt.logs[...].args.campaignId; // Extraer ID del evento
```

Una vez creada, la campaña tiene su propio token de shares y está activa para recibir contribuciones. El creador puede:

- Consultar el progreso de recaudación en cualquier momento
- Retirar fondos cuando lo necesite
- Pausar y reactivar la campaña según sus necesidades

### Para Inversores

Los inversores deben seguir un proceso de varios pasos para contribuir:

**1. Generar Par de Claves**

Antes de la primera contribución, generar un par de claves privada/pública para encriptación:

```javascript
// Usar biblioteca de curva elíptica como elliptic o noble
const EC = require('elliptic').ec;
const ec = new EC('secp256k1'); // Misma curva que Ethereum para compatibilidad

const keyPair = ec.genKeyPair();
const publicKey = keyPair.getPublic();
const privateKey = keyPair.getPrivate();

// Guardar privateKey de forma segura - es necesario para descifrar balances
```

**2. Registrar Clave Pública**

Registrar la clave pública en el contrato del token de shares de la campaña:

```javascript
const campaignInfo = await fundraising.getCampaign(campaignId);
const shareToken = await ethers.getContractAt("ShareTokenEERC20", campaignInfo.shareToken);

await shareToken.registerPublicKey(
  publicKey.getX().toString(),
  publicKey.getY().toString()
);
```

**3. Obtener MockUSDC**

Para testing en Fuji, mintear MockUSDC:

```javascript
const mockUSDC = await ethers.getContractAt("MockUSDC", MOCK_USDC_ADDRESS);
await mockUSDC.mint(
  myAddress,
  ethers.parseUnits("10000", 6) // 10,000 mUSDC
);
```

**4. Aprobar Transferencia**

Autorizar al contrato Fundraising a transferir USDC:

```javascript
const contributionAmount = ethers.parseUnits("1000", 6); // $1,000
await mockUSDC.approve(FUNDRAISING_ADDRESS, contributionAmount);
```

**5. Encriptar Monto**

Encriptar el monto de la contribución usando la clave pública:

```javascript
// Pseudocódigo - la implementación real requiere biblioteca especializada
const encryptedAmount = encrypt(contributionAmount, publicKey);
// encryptedAmount contiene { c1x, c1y, c2x, c2y }
```

**6. Contribuir**

Ejecutar la contribución:

```javascript
await fundraising.contribute(
  campaignId,
  contributionAmount,
  encryptedAmount.c1x,
  encryptedAmount.c1y,
  encryptedAmount.c2x,
  encryptedAmount.c2y
);
```

**7. Verificar Balance Encriptado**

Consultar y descifrar el balance privadamente:

```javascript
const encryptedBalance = await shareToken.getEncryptedBalance(myAddress);
const decryptedBalance = decrypt(encryptedBalance, privateKey);
console.log("Mis shares:", decryptedBalance);
```

### Consultas de Información Pública

Cualquiera puede consultar información pública de campañas:

```javascript
// Obtener detalles completos de una campaña
const campaign = await fundraising.getCampaign(campaignId);
console.log("Meta:", ethers.formatUnits(campaign.totalAmount, 6));
console.log("Recaudado:", ethers.formatUnits(campaign.totalRaised, 6));
console.log("ROI Proyectado:", campaign.roi / 100, "%");

// Listar todas las campañas activas
const activeCampaigns = await fundraising.getActiveCampaigns();
console.log("Campañas activas:", activeCampaigns.length);

// Obtener campañas de un creador específico
const creatorCampaigns = await fundraising.getCampaignsByCreator(creatorAddress);
```

Notablemente, estas consultas revelan información agregada pero no exponen los balances individuales de inversores, preservando su privacidad.

## Consideraciones de Seguridad

### Custodia de Claves Privadas

La seguridad del sistema depende enteramente de que los usuarios mantengan sus claves privadas de encriptación seguras y respaldadas. A diferencia de las claves privadas de Ethereum que controlan acceso a fondos, estas claves controlan la capacidad de descifrar balances y generar pruebas para transferencias.

**Recomendaciones**:

- Almacenar claves privadas encriptadas con contraseña fuerte
- Mantener backups en múltiples ubicaciones seguras
- Nunca compartir claves privadas con terceros no confiables
- Considerar soluciones de hardware wallet para almacenamiento
- Implementar procedimientos de recuperación ante pérdida

Una clave privada perdida resulta en incapacidad permanente de conocer o transferir el balance. Una clave comprometida permite al atacante conocer el balance y potencialmente robar tokens.

### Auditoría de Contratos

Aunque los contratos utilizan bibliotecas bien auditadas de OpenZeppelin y siguen patrones de seguridad establecidos, cualquier sistema que gestiona valor real debe someterse a auditorías de seguridad profesionales antes de deployment de producción.

Áreas que requieren atención especial:

- Validación de pruebas ZK en transferencias encriptadas
- Prevención de overflow/underflow en operaciones de curva elíptica
- Gestión correcta de estados en operaciones nonReentrant
- Verificación de que el sistema de encriptación proporciona las garantías de privacidad esperadas

### Limitaciones Conocidas

**Supply Total Simplificado**: La implementación actual del total supply encriptado es simplificada. Una implementación de producción debería mantener un supply homomórfico que permita verificar que la suma de todos los balances iguala el supply sin revelar balances individuales.

**Validación de Pruebas ZK**: Las transferencias encriptadas requieren pruebas ZK pero la validación actual es básica. Una implementación robusta necesita verificadores ZK completos que validen las pruebas criptográficamente.

**Gas Costs**: Las operaciones con coordenadas de curva elíptica son más costosas en gas que operaciones aritméticas simples. Optimizaciones y uso de L2s pueden mitigar estos costos.

**Interfaz de Usuario**: La complejidad de generar claves, encriptar valores, y crear pruebas ZK requiere bibliotecas client-side sofisticadas. Una UX pulida es esencial para adopción mainstream.

### Privacidad vs. Compliance

El sistema proporciona privacidad fuerte pero incluye mecanismos para cumplimiento regulatorio cuando sea necesario:

**Revelación Selectiva**: Los usuarios pueden compartir sus claves de descifrado con auditores, reguladores, o socios comerciales, permitiendo verificación de balances sin exposición pública.

**Registros On-Chain**: El contrato mantiene registros de contribuciones en USDC (no encriptados) que pueden consultarse por el holder de la dirección o con su permiso. Esto permite reportes fiscales y auditorías sin sacrificar privacidad pública.

**Transparencia de Campañas**: Mientras los balances individuales son privados, el estado agregado de cada campaña (total recaudado, meta, creador) es completamente público, permitiendo verificación de legitimidad.

## Casos de Uso y Aplicaciones

### Real Estate Tokenizado

Desarrolladores inmobiliarios pueden lanzar campañas para proyectos específicos (edificios comerciales, complejos residenciales, desarrollos mixtos). Inversores obtienen participación proporcional en rentas o ganancias de venta sin que competidores, vecinos, o el público general conozcan la estructura de propiedad detallada.

### Financiamiento de Equipamiento Industrial

Empresas pueden recaudar capital para adquirir maquinaria, vehículos, o tecnología específica. Los términos claros (costo del equipamiento, ROI basado en productividad mejorada) facilitan evaluación de inversión, mientras que la privacidad permite a la empresa evitar señalar fortaleza o debilidad financiera a competidores.

### Bonos y Deuda Privada

Empresas pueden emitir deuda tokenizada donde los términos son públicos pero los holders son privados. Esto combina eficiencia de mercados de capital públicos con discreción de colocaciones privadas tradicionales.

### Proyectos en Economías Emergentes

En jurisdicciones con controles de capital, inestabilidad política, o riesgos de expropiación, la capacidad de mantener ownership privado mientras se participa en desarrollo económico local puede ser crítica para proteger a inversores.

### Crowdfunding Comunitario

Comunidades locales pueden financiar infraestructura, proyectos sostenibles, o iniciativas sociales. La privacidad permite que miembros adinerados contribuyan generosamente sin crear expectativas sociales incómodas o tensiones dentro de la comunidad.

## Roadmap y Desarrollo Futuro

### Mejoras Planificadas

**Verificadores ZK Completos**: Implementar verificación criptográfica robusta de pruebas de conocimiento cero para transferencias, garantizando que operaciones son válidas sin revelar valores.

**Supply Homomórfico**: Extender el sistema para que el total supply también se maneje homomórficamente, permitiendo verificar conservación de tokens sin revelar balances.

**Optimizaciones de Gas**: Investigar técnicas para reducir costos de operaciones con curvas elípticas, potencialmente usando precompiles especializados o migrando cómputo pesado a L2.

**Mercado Secundario**: Desarrollar DEX especializado donde tokens de shares puedan negociarse con privacidad mantenida, usando órdenes encriptadas y matching zero-knowledge.

**Distribución de Rendimientos**: Implementar mecanismo para que creadores distribuyan ROI a holders de tokens proporcionalmente, con cálculos que preserven privacidad de balances individuales.

**Interfaz de Usuario Completa**: Construir frontend que maneje complejidad de claves, encriptación, y pruebas ZK transparentemente, ofreciendo UX comparable a plataformas de crowdfunding tradicionales.

**Integración con Oráculos**: Conectar campañas con oráculos de precio y datos del mundo real para triggers automáticos basados en métricas de proyecto (por ejemplo, distribución automática de rendimientos cuando rentas alcanzan cierto umbral).

**Gobernanza Descentralizada**: Transicionar control de creación de campañas desde modelo owner único a DAO donde la comunidad vota sobre qué proyectos pueden usar la plataforma.

### Investigación de Privacidad Avanzada

Explorar técnicas adicionales para fortalecer garantías de privacidad:

- **Confidential Transactions**: Integrar esquemas como Pedersen Commitments para mejorar eficiencia
- **Ring Signatures**: Permitir contribuciones donde el inversor específico es privado dentro de un grupo
- **Stealth Addresses**: Generar direcciones de recepción únicas por transacción para prevenir correlación
- **Multi-Party Computation**: Habilitar cálculos colaborativos sobre datos privados sin revelarlos

### Expansión a Otras Cadenas

El sistema está diseñado para ser chain-agnostic. Futuras implementaciones podrían desplegarse en:

- **Ethereum Mainnet**: Para máxima seguridad y liquidez
- **Polygon**: Para costos reducidos manteniendo compatibilidad EVM
- **Arbitrum/Optimism**: Para beneficios de L2 con seguridad de Ethereum
- **Avalanche Mainnet**: Para throughput alto y finalidad rápida
- **Cadenas específicas de privacidad**: Como Secret Network o Oasis

Implementaciones cross-chain permitirían inversores en una cadena contribuir a proyectos en otra, expandiendo el pool de capital disponible.

## Documentación Adicional

Documentación técnica detallada de cada contrato está disponible en el directorio `docs/`:

- **[ShareTokenEERC20.md](docs/ShareTokenEERC20.md)**: Arquitectura del sistema de encriptación, gestión de claves públicas, flujos de minteo y transferencia, fortalezas en privacidad
- **[Fundraising.md](docs/Fundraising.md)**: Modelo de campañas múltiples, integración con eERC20, flujos de contribución y retiro, casos de uso
- **[MockUSDC.md](docs/MockUSDC.md)**: Propósito del token de testing, compatibilidad con USDC real, migración a producción

Estos documentos proporcionan análisis profundos de cada componente incluyendo diagramas de flujo en Mermaid, consideraciones de implementación, y explicaciones de decisiones de diseño.

## Contribuciones y Comunidad

Este proyecto es experimental y está en desarrollo activo. Contribuciones, reportes de bugs, y sugerencias de mejora son bienvenidas.

Para reportar problemas de seguridad, por favor contactar directamente a los maintainers en lugar de abrir issues públicos. Los descubrimientos de vulnerabilidades serán reconocidos apropiadamente.

Áreas donde contribuciones serían particularmente valiosas:

- Optimizaciones de gas en operaciones de curva elíptica
- Implementaciones de verificadores ZK eficientes
- Bibliotecas client-side para manejo de claves y encriptación
- Componentes de interfaz de usuario reutilizables
- Tests adicionales cubriendo edge cases
- Documentación y tutoriales para desarrolladores

## Licencia

Este proyecto está licenciado bajo MIT License, permitiendo uso, modificación, y distribución libre tanto para propósitos comerciales como no comerciales.

Los contratos de OpenZeppelin utilizados como dependencias mantienen sus propias licencias MIT.

---

**Nota**: Este sistema está desplegado en testnet con propósitos de demostración y desarrollo. Los tokens no tienen valor real y no deben tratarse como inversiones. Cualquier deployment en mainnet con valor real debe someterse primero a auditorías de seguridad comprehensivas y cumplir con todas las regulaciones aplicables en las jurisdicciones relevantes.

Para preguntas técnicas o soporte, consultar la documentación detallada en el directorio `docs/` o revisar el código fuente en `contracts/`.

