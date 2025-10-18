# ShareTokenEERC20

## Introducción

El contrato ShareTokenEERC20 representa una implementación innovadora de tokens de participación que incorpora criptografía de curva elíptica para garantizar la privacidad absoluta de los balances de los inversores. A diferencia de los tokens ERC20 tradicionales donde cualquier persona puede consultar el balance de cualquier dirección, este contrato mantiene todos los balances completamente encriptados en la blockchain.

Cada token ShareTokenEERC20 representa una participación en una campaña de fundraising específica, y los inversores pueden mantener, transferir y gestionar estos tokens sin revelar públicamente cuántos poseen. Esta característica es fundamental para proteger la privacidad financiera de los participantes, especialmente en contextos donde la divulgación del tamaño de las inversiones podría ser sensible o indeseable.

## Arquitectura del Sistema de Encriptación

### Fundamentos de la Criptografía de Curva Elíptica

El contrato utiliza un esquema de encriptación homomórfica basado en curvas elípticas, donde cada balance encriptado se representa mediante cuatro coordenadas que conforman dos puntos en la curva. Esta representación permite realizar operaciones aritméticas sobre valores encriptados sin necesidad de descifrarlos primero.

La estructura `EncryptedBalance` almacena estas cuatro coordenadas:

```solidity
struct EncryptedBalance {
    uint256 c1x;  // Coordenada X del primer punto
    uint256 c1y;  // Coordenada Y del primer punto
    uint256 c2x;  // Coordenada X del segundo punto
    uint256 c2y;  // Coordenada Y del segundo punto
}
```

Estos puntos representan el cifrado del balance real del usuario. La propiedad homomórfica del esquema permite que los balances encriptados se puedan sumar o restar directamente en su forma cifrada, lo cual es esencial para realizar transferencias sin exponer los montos involucrados.

### Sistema de Claves Públicas

Cada usuario que desea participar en el sistema debe primero registrar su clave pública, que también está representada como un punto en la curva elíptica:

```solidity
struct PublicKey {
    uint256 x;  // Coordenada X de la clave pública
    uint256 y;  // Coordenada Y de la clave pública
}
```

La clave pública permite que el sistema encripte valores específicamente para ese usuario, de manera que solo el poseedor de la clave privada correspondiente pueda descifrar y conocer su balance real. Este mecanismo garantiza que ni siquiera el operador del contrato puede conocer los balances individuales de los usuarios.

## Funcionalidades Principales

### Registro de Usuarios

Antes de poder recibir tokens encriptados, cada dirección debe registrarse en el sistema proporcionando su clave pública. Esta operación se realiza una sola vez por dirección y es irreversible, asegurando que las claves no puedan ser modificadas posteriormente.

```solidity
function registerPublicKey(uint256 publicKeyX, uint256 publicKeyY) external
```

El proceso de registro valida que las coordenadas proporcionadas sean válidas y que el usuario no esté previamente registrado. Una vez completado, el usuario puede recibir y gestionar tokens encriptados.

### Minteo Encriptado

El proceso de minteo es ejecutado exclusivamente por el contrato de Fundraising cuando un inversor realiza una contribución. A diferencia del minteo tradicional donde se especifica una cantidad numérica directa, aquí se proporcionan las coordenadas del balance encriptado:

```solidity
function mintEncrypted(
    address to,
    uint256 c1x,
    uint256 c1y,
    uint256 c2x,
    uint256 c2y
) external
```

El contrato verifica que el llamador sea el minter autorizado y que el destinatario tenga una clave pública registrada. Luego almacena el balance encriptado, y nadie excepto el usuario con la clave privada correspondiente puede conocer cuántos tokens fueron minteados.

### Transferencias Encriptadas

El sistema permite transferir tokens entre usuarios manteniendo la privacidad. El remitente debe proporcionar su nuevo balance encriptado después de la transferencia, así como el monto encriptado para el destinatario. Además, se requiere una prueba de conocimiento cero (ZK proof) que valide que la transferencia es legítima sin revelar los montos involucrados:

```solidity
function transferEncrypted(
    address to,
    EncryptedBalance memory newSenderBalance,
    EncryptedBalance memory receiverAmount,
    bytes memory proof
) external
```

Este mecanismo asegura que los usuarios no puedan crear tokens de la nada ni transferir más de lo que poseen, todo mientras mantienen sus balances completamente privados.

### Consulta de Balances

Los usuarios pueden consultar su balance encriptado en cualquier momento:

```solidity
function getEncryptedBalance(address user) external view returns (EncryptedBalance memory)
```

Sin embargo, lo que obtienen son las coordenadas encriptadas. Para conocer el valor real, necesitan usar su clave privada y realizar el proceso de descifrado fuera de la blockchain, típicamente en el cliente.

## Fortalezas del Sistema

### Privacidad Financiera Total

La principal fortaleza de este diseño es la privacidad absoluta de los balances. En sistemas blockchain tradicionales, toda la información financiera es completamente pública y rastreable. Cualquier persona puede ver exactamente cuántos tokens posee cada dirección, cuándo los recibió, y a quién los transfirió.

Con ShareTokenEERC20, esta información permanece completamente oculta. Un observador externo solo puede ver que existen transacciones, pero no puede determinar los montos involucrados. Esto protege a los inversores de:

- Análisis de sus patrones de inversión por competidores
- Exposición pública de su situación financiera
- Targeting malicioso basado en el tamaño de sus tenencias
- Presión social relacionada con sus decisiones de inversión

### Seguridad Criptográfica

El uso de criptografía de curva elíptica proporciona seguridad computacional robusta. Descifrar un balance sin poseer la clave privada correspondiente requeriría resolver el problema del logaritmo discreto en curvas elípticas, que es computacionalmente inviable con la tecnología actual.

### Auditoría Selectiva

Aunque los balances son privados, los usuarios pueden optar por revelar su información financiera de manera selectiva. Un usuario puede proporcionar su clave privada a un auditor, regulador o socio comercial, permitiéndoles verificar el balance sin hacer esta información pública para todo el mundo.

### Integración con Sistema de Fundraising

El contrato está diseñado específicamente para integrarse sin fricción con el sistema de fundraising. Cada campaña obtiene automáticamente su propio token de shares encriptado, y el proceso de contribución maneja la encriptación de forma transparente para el usuario final.

## Flujo de Registro y Minteo

```mermaid
sequenceDiagram
    participant Usuario
    participant ShareToken
    participant Fundraising
    
    Usuario->>Usuario: Genera par de claves (privada/pública)
    Usuario->>ShareToken: registerPublicKey(publicKeyX, publicKeyY)
    ShareToken->>ShareToken: Valida que usuario no esté registrado
    ShareToken->>ShareToken: Almacena clave pública
    ShareToken-->>Usuario: Confirmación (evento UserRegistered)
    
    Note over Usuario,Fundraising: Usuario contribuye a campaña
    
    Usuario->>Usuario: Encripta cantidad con su clave pública
    Usuario->>Fundraising: contribute(campaignId, amount, c1x, c1y, c2x, c2y)
    Fundraising->>Fundraising: Transfiere USDC del usuario
    Fundraising->>ShareToken: mintEncrypted(usuario, c1x, c1y, c2x, c2y)
    ShareToken->>ShareToken: Verifica que caller sea minter autorizado
    ShareToken->>ShareToken: Verifica que usuario esté registrado
    ShareToken->>ShareToken: Almacena balance encriptado
    ShareToken-->>Fundraising: Confirmación
    ShareToken-->>Usuario: Evento EncryptedMint
    Fundraising-->>Usuario: Evento ContributionMade
    
    Note over Usuario: Usuario posee shares pero balance es privado
```

## Flujo de Transferencia Encriptada

```mermaid
sequenceDiagram
    participant Remitente
    participant ShareToken
    participant Destinatario
    participant ZKProver
    
    Note over Remitente: Remitente decide transferir tokens
    
    Remitente->>Remitente: Descifra su balance actual con clave privada
    Remitente->>Remitente: Calcula nuevo balance (actual - transferencia)
    Remitente->>ShareToken: getPublicKey(destinatario)
    ShareToken-->>Remitente: Clave pública del destinatario
    
    Remitente->>Remitente: Encripta nuevo balance propio
    Remitente->>Remitente: Encripta cantidad para destinatario
    
    Note over Remitente,ZKProver: Genera prueba ZK de validez
    
    Remitente->>ZKProver: Solicita prueba (balance actual, monto, nuevo balance)
    ZKProver->>ZKProver: Genera prueba sin revelar valores
    ZKProver-->>Remitente: Prueba ZK
    
    Remitente->>ShareToken: transferEncrypted(to, newBalance, receiverAmount, proof)
    ShareToken->>ShareToken: Verifica usuarios registrados
    ShareToken->>ShareToken: Valida prueba ZK
    ShareToken->>ShareToken: Actualiza balance encriptado del remitente
    ShareToken->>ShareToken: Actualiza balance encriptado del destinatario
    ShareToken-->>Remitente: Evento EncryptedTransfer
    ShareToken-->>Destinatario: Evento EncryptedTransfer
    
    Note over Destinatario: Destinatario descifra con su clave para ver nuevo balance
```

## Consideraciones de Implementación

### Gestión de Claves Privadas

La seguridad del sistema depende completamente de que los usuarios mantengan sus claves privadas seguras. Si un usuario pierde su clave privada, pierde permanentemente la capacidad de descifrar su balance y de generar las pruebas necesarias para transferir sus tokens. Por otro lado, si la clave es comprometida, un atacante podría conocer el balance del usuario y potencialmente robar sus tokens.

Se recomienda que las aplicaciones cliente implementen:

- Almacenamiento seguro de claves con encriptación adicional
- Sistemas de backup y recuperación robustos
- Carteras de hardware cuando sea posible
- Educación clara a los usuarios sobre la importancia de la custodia de claves

### Computación de Pruebas ZK

La generación de pruebas de conocimiento cero es computacionalmente intensiva y debe realizarse en el cliente. Las aplicaciones frontend necesitan integrar bibliotecas especializadas de ZK y manejar los tiempos de espera durante la generación de pruebas, que pueden tomar varios segundos dependiendo del hardware del usuario.

### Limitaciones del Total Supply

El total supply encriptado en el contrato actual es una simplificación. En una implementación de producción completa, el total supply también debería manejarse de forma homomórfica, permitiendo sumar cada nuevo minteo al supply existente en su forma encriptada. Esto permitiría verificar matemáticamente que la suma de todos los balances individuales iguala el supply total sin revelar ningún balance individual.

## Casos de Uso

### Protección de Inversores Institucionales

Fondos de inversión y entidades institucionales frecuentemente necesitan mantener sus estrategias de inversión confidenciales. El uso de balances encriptados les permite participar en oportunidades de fundraising sin exponer públicamente el tamaño de sus posiciones.

### Cumplimiento Regulatorio Selectivo

En jurisdicciones donde se requiere reporte regulatorio, los inversores pueden compartir sus claves de descifrado exclusivamente con las autoridades pertinentes, cumpliendo con regulaciones sin sacrificar privacidad frente al público general.

### Prevención de Front-Running

En mercados secundarios donde estos tokens puedan negociarse, el desconocimiento de los tamaños de las órdenes previene estrategias de front-running y manipulación de mercado basadas en la observación de transacciones grandes.

### Democratización del Acceso

Al eliminar la exposición pública del tamaño de las inversiones, se reduce la barrera psicológica para inversores pequeños que podrían sentirse intimidados o juzgados por el tamaño modesto de sus participaciones.

## Conclusión

ShareTokenEERC20 representa un avance significativo en la protección de la privacidad financiera dentro de sistemas blockchain. Al combinar la transparencia y auditabilidad inherentes de las blockchain públicas con la privacidad proporcionada por criptografía avanzada, el contrato logra un equilibrio entre estos objetivos aparentemente contradictorios.

La implementación demuestra que es posible construir sistemas financieros descentralizados que respeten la privacidad de los participantes sin sacrificar la verificabilidad y seguridad que hacen valiosa a la tecnología blockchain. Para inversores y creadores de campañas por igual, esta capacidad de mantener información financiera sensible privada mientras se participa en ecosistemas públicos abre nuevas posibilidades para adopción más amplia de tecnologías descentralizadas.

