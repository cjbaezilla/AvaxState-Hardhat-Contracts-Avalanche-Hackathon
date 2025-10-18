// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ShareTokenEERC20
 * @notice Token eERC20 que representa shares de una campaña de fundraising
 * @dev Implementa balances encriptados usando coordenadas de curva elíptica
 */
contract ShareTokenEERC20 is Ownable {
    string public name;
    string public symbol;
    uint8 public constant decimals = 6;

    // Estructura para almacenar balances encriptados
    struct EncryptedBalance {
        uint256 c1x;
        uint256 c1y;
        uint256 c2x;
        uint256 c2y;
    }

    // Estructura para almacenar claves públicas de usuarios
    struct PublicKey {
        uint256 x;
        uint256 y;
    }

    // Almacenamiento de balances encriptados por usuario
    mapping(address => EncryptedBalance) private encryptedBalances;

    // Almacenamiento de claves públicas por usuario
    mapping(address => PublicKey) public userPublicKeys;

    // Total supply encriptado
    EncryptedBalance public totalSupplyEncrypted;

    // Dirección autorizada para hacer mint (contrato Fundraising)
    address public minter;

    // Eventos
    event UserRegistered(address indexed user, uint256 publicKeyX, uint256 publicKeyY);
    event EncryptedMint(address indexed to, bytes encryptedAmount);
    event EncryptedTransfer(address indexed from, address indexed to, bytes encryptedAmount);
    event EncryptedBurn(address indexed from, bytes encryptedAmount);
    event MinterSet(address indexed minter);

    /**
     * @notice Constructor del token eERC20
     * @param _name Nombre del token
     * @param _symbol Símbolo del token
     */
    constructor(string memory _name, string memory _symbol) Ownable(msg.sender) {
        name = _name;
        symbol = _symbol;
    }

    /**
     * @notice Establece la dirección autorizada para mintear
     * @param _minter Dirección del contrato Fundraising
     */
    function setMinter(address _minter) external onlyOwner {
        require(_minter != address(0), "Invalid minter address");
        minter = _minter;
        emit MinterSet(_minter);
    }

    /**
     * @notice Registra la clave pública de un usuario
     * @param publicKeyX Coordenada X de la clave pública
     * @param publicKeyY Coordenada Y de la clave pública
     */
    function registerPublicKey(uint256 publicKeyX, uint256 publicKeyY) external {
        require(userPublicKeys[msg.sender].x == 0, "User already registered");
        require(publicKeyX != 0 && publicKeyY != 0, "Invalid public key");

        userPublicKeys[msg.sender] = PublicKey({
            x: publicKeyX,
            y: publicKeyY
        });

        emit UserRegistered(msg.sender, publicKeyX, publicKeyY);
    }

    /**
     * @notice Verifica si un usuario tiene clave pública registrada
     * @param user Dirección del usuario
     */
    function isUserRegistered(address user) public view returns (bool) {
        return userPublicKeys[user].x != 0;
    }

    /**
     * @notice Obtiene la clave pública de un usuario
     * @param user Dirección del usuario
     */
    function getPublicKey(address user) external view returns (PublicKey memory) {
        return userPublicKeys[user];
    }

    /**
     * @notice Mintea tokens encriptados a un usuario
     * @param to Dirección del destinatario
     * @param c1x Coordenada c1x del balance encriptado
     * @param c1y Coordenada c1y del balance encriptado
     * @param c2x Coordenada c2x del balance encriptado
     * @param c2y Coordenada c2y del balance encriptado
     */
    function mintEncrypted(
        address to,
        uint256 c1x,
        uint256 c1y,
        uint256 c2x,
        uint256 c2y
    ) external {
        require(msg.sender == minter, "Only minter can mint");
        require(isUserRegistered(to), "User not registered");

        encryptedBalances[to] = EncryptedBalance({
            c1x: c1x,
            c1y: c1y,
            c2x: c2x,
            c2y: c2y
        });

        // Actualizar total supply encriptado (simplificado)
        totalSupplyEncrypted = EncryptedBalance({
            c1x: c1x,
            c1y: c1y,
            c2x: c2x,
            c2y: c2y
        });

        bytes memory encryptedAmount = abi.encodePacked(c1x, c1y, c2x, c2y);
        emit EncryptedMint(to, encryptedAmount);
    }

    /**
     * @notice Obtiene el balance encriptado de un usuario
     * @param user Dirección del usuario
     */
    function getEncryptedBalance(address user) external view returns (EncryptedBalance memory) {
        return encryptedBalances[user];
    }

    /**
     * @notice Transfiere tokens encriptados entre usuarios
     * @param to Dirección del destinatario
     * @param newSenderBalance Nuevo balance encriptado del remitente
     * @param receiverAmount Cantidad encriptada para el destinatario
     * @param proof Prueba ZK de la transferencia válida
     */
    function transferEncrypted(
        address to,
        EncryptedBalance memory newSenderBalance,
        EncryptedBalance memory receiverAmount,
        bytes memory proof
    ) external {
        require(isUserRegistered(msg.sender), "Sender not registered");
        require(isUserRegistered(to), "Receiver not registered");

        // Actualizar balance del remitente
        encryptedBalances[msg.sender] = newSenderBalance;

        // Actualizar balance del destinatario
        encryptedBalances[to] = EncryptedBalance({
            c1x: receiverAmount.c1x,
            c1y: receiverAmount.c1y,
            c2x: receiverAmount.c2x,
            c2y: receiverAmount.c2y
        });

        bytes memory encryptedAmount = abi.encodePacked(
            receiverAmount.c1x,
            receiverAmount.c1y,
            receiverAmount.c2x,
            receiverAmount.c2y
        );

        emit EncryptedTransfer(msg.sender, to, encryptedAmount);
    }
}

