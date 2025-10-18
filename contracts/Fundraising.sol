// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./ShareTokenEERC20.sol";

/**
 * @title Fundraising
 * @notice Contrato principal para gestionar múltiples campañas de fundraising
 * @dev Cada campaña emite su propio token eERC20 de shares en ratio 1:1 con USDC
 */
contract Fundraising is Ownable, ReentrancyGuard {
    // Estructura de campaña
    struct Campaign {
        string title;
        string imageLink;
        string description;
        string placeAddress;      // Dirección del lugar/proyecto
        uint256 totalAmount;      // Goal en USDC (6 decimals)
        address creator;          // Dirección del creador
        uint256 roi;              // ROI esperado (basis points, ej: 1500 = 15%)
        uint256 availableTokens;  // Shares disponibles
        bool active;              // Estado de la campaña
        address shareToken;       // Dirección del token eERC20 de shares
        uint256 totalRaised;      // Total recaudado en USDC
    }

    // Token USDC (mock para testing)
    IERC20 public immutable usdcToken;

    // Almacenamiento de campañas
    mapping(uint256 => Campaign) public campaigns;
    uint256 public campaignCount;

    // Tracking de shares por usuario por campaña
    mapping(address => mapping(uint256 => uint256)) public userShares;

    // Tracking de contribuciones en USDC por usuario por campaña
    mapping(address => mapping(uint256 => uint256)) public userContributions;

    // Eventos
    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed creator,
        address shareToken,
        string title,
        uint256 totalAmount
    );

    event ContributionMade(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount,
        uint256 shares
    );

    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 amount
    );

    event CampaignStatusChanged(
        uint256 indexed campaignId,
        bool active
    );

    /**
     * @notice Constructor del contrato Fundraising
     * @param _usdcToken Dirección del token USDC (o mock)
     */
    constructor(address _usdcToken) Ownable(msg.sender) {
        require(_usdcToken != address(0), "Invalid USDC token address");
        usdcToken = IERC20(_usdcToken);
    }

    /**
     * @notice Crea una nueva campaña de fundraising
     * @param title Título de la campaña
     * @param imageLink Enlace a la imagen de la campaña
     * @param description Descripción de la campaña
     * @param placeAddress Dirección del lugar/proyecto
     * @param totalAmount Meta de recaudación en USDC (6 decimals)
     * @param roi ROI esperado en basis points (ej: 1500 = 15%)
     * @param availableTokens Cantidad de shares disponibles
     */
    function createCampaign(
        string memory title,
        string memory imageLink,
        string memory description,
        string memory placeAddress,
        uint256 totalAmount,
        uint256 roi,
        uint256 availableTokens
    ) external onlyOwner returns (uint256) {
        require(bytes(title).length > 0, "Title required");
        require(totalAmount > 0, "Total amount must be positive");
        require(availableTokens > 0, "Available tokens must be positive");

        uint256 campaignId = campaignCount++;

        // Crear el token eERC20 para esta campaña
        string memory tokenName = string(abi.encodePacked("Share - ", title));
        string memory tokenSymbol = string(abi.encodePacked("SH-", _toString(campaignId)));
        
        ShareTokenEERC20 shareToken = new ShareTokenEERC20(tokenName, tokenSymbol);
        shareToken.setMinter(address(this));

        // Crear la campaña
        campaigns[campaignId] = Campaign({
            title: title,
            imageLink: imageLink,
            description: description,
            placeAddress: placeAddress,
            totalAmount: totalAmount,
            creator: msg.sender,
            roi: roi,
            availableTokens: availableTokens,
            active: true,
            shareToken: address(shareToken),
            totalRaised: 0
        });

        emit CampaignCreated(campaignId, msg.sender, address(shareToken), title, totalAmount);

        return campaignId;
    }

    /**
     * @notice Permite a un usuario contribuir USDC a una campaña y recibir shares
     * @param campaignId ID de la campaña
     * @param amount Cantidad de USDC a contribuir (6 decimals)
     * @param c1x Coordenada c1x del balance encriptado de shares
     * @param c1y Coordenada c1y del balance encriptado de shares
     * @param c2x Coordenada c2x del balance encriptado de shares
     * @param c2y Coordenada c2y del balance encriptado de shares
     */
    function contribute(
        uint256 campaignId,
        uint256 amount,
        uint256 c1x,
        uint256 c1y,
        uint256 c2x,
        uint256 c2y
    ) external nonReentrant {
        Campaign storage campaign = campaigns[campaignId];
        
        require(campaign.creator != address(0), "Campaign does not exist");
        require(campaign.active, "Campaign not active");
        require(amount > 0, "Amount must be positive");
        require(campaign.totalRaised + amount <= campaign.totalAmount, "Exceeds campaign goal");

        // Verificar que el usuario tenga suficiente USDC y allowance
        require(usdcToken.balanceOf(msg.sender) >= amount, "Insufficient USDC balance");
        require(usdcToken.allowance(msg.sender, address(this)) >= amount, "Insufficient allowance");

        // Transferir USDC del usuario al contrato
        require(usdcToken.transferFrom(msg.sender, address(this), amount), "USDC transfer failed");

        // Calcular shares (ratio 1:1)
        uint256 shares = amount;

        // Verificar que haya shares disponibles
        uint256 totalSharesIssued = campaign.totalRaised;
        require(totalSharesIssued + shares <= campaign.availableTokens, "Not enough shares available");

        // Actualizar tracking
        campaign.totalRaised += amount;
        userContributions[msg.sender][campaignId] += amount;
        userShares[msg.sender][campaignId] += shares;

        // Mintear shares encriptados al usuario
        ShareTokenEERC20 shareToken = ShareTokenEERC20(campaign.shareToken);
        shareToken.mintEncrypted(msg.sender, c1x, c1y, c2x, c2y);

        emit ContributionMade(campaignId, msg.sender, amount, shares);
    }

    /**
     * @notice Permite al creador de la campaña retirar los fondos recaudados
     * @param campaignId ID de la campaña
     */
    function withdrawFunds(uint256 campaignId) external nonReentrant {
        Campaign storage campaign = campaigns[campaignId];
        
        require(campaign.creator == msg.sender, "Only campaign creator");
        require(campaign.totalRaised > 0, "No funds to withdraw");

        uint256 amount = campaign.totalRaised;
        campaign.totalRaised = 0;

        // Transferir USDC al creador
        require(usdcToken.transfer(msg.sender, amount), "USDC transfer failed");

        emit FundsWithdrawn(campaignId, msg.sender, amount);
    }

    /**
     * @notice Permite al creador pausar o reactivar su campaña
     * @param campaignId ID de la campaña
     */
    function toggleCampaignStatus(uint256 campaignId) external {
        Campaign storage campaign = campaigns[campaignId];
        
        require(campaign.creator == msg.sender, "Only campaign creator");

        campaign.active = !campaign.active;

        emit CampaignStatusChanged(campaignId, campaign.active);
    }

    /**
     * @notice Obtiene información completa de una campaña
     * @param campaignId ID de la campaña
     */
    function getCampaign(uint256 campaignId) external view returns (Campaign memory) {
        require(campaigns[campaignId].creator != address(0), "Campaign does not exist");
        return campaigns[campaignId];
    }

    /**
     * @notice Obtiene los shares de un usuario en una campaña específica
     * @param user Dirección del usuario
     * @param campaignId ID de la campaña
     */
    function getUserShares(address user, uint256 campaignId) external view returns (uint256) {
        return userShares[user][campaignId];
    }

    /**
     * @notice Obtiene la contribución total de un usuario en una campaña
     * @param user Dirección del usuario
     * @param campaignId ID de la campaña
     */
    function getUserContribution(address user, uint256 campaignId) external view returns (uint256) {
        return userContributions[user][campaignId];
    }

    /**
     * @notice Obtiene la lista de IDs de campañas activas
     */
    function getActiveCampaigns() external view returns (uint256[] memory) {
        uint256 activeCount = 0;
        
        // Contar campañas activas
        for (uint256 i = 0; i < campaignCount; i++) {
            if (campaigns[i].active) {
                activeCount++;
            }
        }

        // Crear array con IDs de campañas activas
        uint256[] memory activeCampaignIds = new uint256[](activeCount);
        uint256 index = 0;
        
        for (uint256 i = 0; i < campaignCount; i++) {
            if (campaigns[i].active) {
                activeCampaignIds[index] = i;
                index++;
            }
        }

        return activeCampaignIds;
    }

    /**
     * @notice Obtiene las campañas creadas por un usuario específico
     * @param creator Dirección del creador
     */
    function getCampaignsByCreator(address creator) external view returns (uint256[] memory) {
        uint256 creatorCampaignCount = 0;
        
        // Contar campañas del creador
        for (uint256 i = 0; i < campaignCount; i++) {
            if (campaigns[i].creator == creator) {
                creatorCampaignCount++;
            }
        }

        // Crear array con IDs de campañas del creador
        uint256[] memory creatorCampaignIds = new uint256[](creatorCampaignCount);
        uint256 index = 0;
        
        for (uint256 i = 0; i < campaignCount; i++) {
            if (campaigns[i].creator == creator) {
                creatorCampaignIds[index] = i;
                index++;
            }
        }

        return creatorCampaignIds;
    }

    /**
     * @dev Convierte uint256 a string
     */
    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) {
            return "0";
        }
        
        uint256 temp = value;
        uint256 digits;
        
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        
        bytes memory buffer = new bytes(digits);
        
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        
        return string(buffer);
    }
}

