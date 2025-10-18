// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockUSDC
 * @notice Token ERC20 de prueba que simula USDC
 * @dev Cualquiera puede hacer mint para facilitar testing
 */
contract MockUSDC is ERC20 {
    uint8 private constant DECIMALS = 6;

    constructor() ERC20("Mock USDC", "mUSDC") {}

    /**
     * @notice Retorna los decimales del token (6 como USDC real)
     */
    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }

    /**
     * @notice Permite a cualquier usuario mintear tokens para testing
     * @param to Dirección que recibirá los tokens
     * @param amount Cantidad de tokens a mintear (con 6 decimales)
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

