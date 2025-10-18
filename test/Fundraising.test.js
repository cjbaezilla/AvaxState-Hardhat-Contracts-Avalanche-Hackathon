const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Sistema de Fundraising eERC20", function () {
  let mockUSDC;
  let fundraising;
  let shareToken;
  let owner;
  let user1;
  let user2;

  const USDC_DECIMALS = 6;
  const CAMPAIGN_GOAL = ethers.parseUnits("1000", USDC_DECIMALS); // 1,000 USDC
  const AVAILABLE_SHARES = ethers.parseUnits("1000", USDC_DECIMALS); // 1,000 shares
  const ROI = 1500; // 15%

  beforeEach(async function () {
    // Obtener signers
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy MockUSDC
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();

    // Deploy Fundraising
    const Fundraising = await ethers.getContractFactory("Fundraising");
    fundraising = await Fundraising.deploy(await mockUSDC.getAddress());
    await fundraising.waitForDeployment();

    // Mintear USDC para los usuarios
    const mintAmount = ethers.parseUnits("5000", USDC_DECIMALS);
    await mockUSDC.mint(user1.address, mintAmount);
    await mockUSDC.mint(user2.address, mintAmount);
  });

  describe("Deployment", function () {
    it("Debe deployar correctamente el MockUSDC", async function () {
      expect(await mockUSDC.name()).to.equal("Mock USDC");
      expect(await mockUSDC.symbol()).to.equal("mUSDC");
      expect(await mockUSDC.decimals()).to.equal(USDC_DECIMALS);
    });

    it("Debe deployar correctamente el contrato Fundraising", async function () {
      expect(await fundraising.owner()).to.equal(owner.address);
      expect(await fundraising.usdcToken()).to.equal(await mockUSDC.getAddress());
      expect(await fundraising.campaignCount()).to.equal(0);
    });

    it("Debe permitir mintear USDC a cualquier usuario", async function () {
      const balance = await mockUSDC.balanceOf(user1.address);
      expect(balance).to.equal(ethers.parseUnits("5000", USDC_DECIMALS));
    });
  });

  describe("Creación de Campañas", function () {
    it("Solo el owner puede crear campañas", async function () {
      await expect(
        fundraising.connect(user1).createCampaign(
          "Test Campaign",
          "https://image.com/test.jpg",
          "Una campaña de prueba",
          "Calle Principal 123, Santiago",
          CAMPAIGN_GOAL,
          ROI,
          AVAILABLE_SHARES
        )
      ).to.be.revertedWithCustomError(fundraising, "OwnableUnauthorizedAccount");
    });

    it("Debe crear una campaña correctamente", async function () {
      const tx = await fundraising.createCampaign(
        "Test Campaign",
        "https://image.com/test.jpg",
        "Una campaña de prueba",
        "Calle Principal 123, Santiago",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );

      await expect(tx)
        .to.emit(fundraising, "CampaignCreated")
        .withArgs(0, owner.address, await ethers.getAddress(await (await tx.wait()).logs[0].address), "Test Campaign", CAMPAIGN_GOAL);

      const campaign = await fundraising.getCampaign(0);
      expect(campaign.title).to.equal("Test Campaign");
      expect(campaign.imageLink).to.equal("https://image.com/test.jpg");
      expect(campaign.description).to.equal("Una campaña de prueba");
      expect(campaign.placeAddress).to.equal("Calle Principal 123, Santiago");
      expect(campaign.totalAmount).to.equal(CAMPAIGN_GOAL);
      expect(campaign.creator).to.equal(owner.address);
      expect(campaign.roi).to.equal(ROI);
      expect(campaign.availableTokens).to.equal(AVAILABLE_SHARES);
      expect(campaign.active).to.be.true;
      expect(campaign.totalRaised).to.equal(0);
      expect(campaign.shareToken).to.not.equal(ethers.ZeroAddress);
    });

    it("Debe incrementar el contador de campañas", async function () {
      await fundraising.createCampaign(
        "Campaign 1",
        "https://image.com/1.jpg",
        "Descripción 1",
        "Av. Libertador 456, Valparaíso",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );

      expect(await fundraising.campaignCount()).to.equal(1);

      await fundraising.createCampaign(
        "Campaign 2",
        "https://image.com/2.jpg",
        "Descripción 2",
        "Calle Sur 789, Concepción",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );

      expect(await fundraising.campaignCount()).to.equal(2);
    });

    it("No debe permitir crear campaña sin título", async function () {
      await expect(
        fundraising.createCampaign(
          "",
          "https://image.com/test.jpg",
          "Descripción",
          "Calle Test 100",
          CAMPAIGN_GOAL,
          ROI,
          AVAILABLE_SHARES
        )
      ).to.be.revertedWith("Title required");
    });

    it("No debe permitir crear campaña con totalAmount en 0", async function () {
      await expect(
        fundraising.createCampaign(
          "Test",
          "https://image.com/test.jpg",
          "Descripción",
          "Calle Test 100",
          0,
          ROI,
          AVAILABLE_SHARES
        )
      ).to.be.revertedWith("Total amount must be positive");
    });
  });

  describe("Contribuciones", function () {
    beforeEach(async function () {
      // Crear una campaña
      await fundraising.createCampaign(
        "Test Campaign",
        "https://image.com/test.jpg",
        "Una campaña de prueba",
        "Calle Principal 123, Santiago",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );

      // Obtener el ShareToken
      const campaign = await fundraising.getCampaign(0);
      shareToken = await ethers.getContractAt("ShareTokenEERC20", campaign.shareToken);

      // Registrar clave pública del usuario (coordenadas ficticias)
      await shareToken.connect(user1).registerPublicKey(12345, 67890);
    });

    it("Debe permitir contribuir a una campaña activa", async function () {
      const contributionAmount = ethers.parseUnits("100", USDC_DECIMALS);
      
      // Aprobar USDC
      await mockUSDC.connect(user1).approve(await fundraising.getAddress(), contributionAmount);

      // Contribuir (con coordenadas encriptadas ficticias)
      const tx = await fundraising.connect(user1).contribute(
        0,
        contributionAmount,
        11111,
        22222,
        33333,
        44444
      );

      await expect(tx)
        .to.emit(fundraising, "ContributionMade")
        .withArgs(0, user1.address, contributionAmount, contributionAmount);

      // Verificar tracking
      expect(await fundraising.getUserContribution(user1.address, 0)).to.equal(contributionAmount);
      expect(await fundraising.getUserShares(user1.address, 0)).to.equal(contributionAmount);

      // Verificar campaña actualizada
      const campaign = await fundraising.getCampaign(0);
      expect(campaign.totalRaised).to.equal(contributionAmount);
    });

    it("No debe permitir contribuir sin aprobar USDC", async function () {
      const contributionAmount = ethers.parseUnits("100", USDC_DECIMALS);

      await expect(
        fundraising.connect(user1).contribute(
          0,
          contributionAmount,
          11111,
          22222,
          33333,
          44444
        )
      ).to.be.revertedWith("Insufficient allowance");
    });

    it("No debe permitir contribuir a campaña inactiva", async function () {
      // Pausar campaña
      await fundraising.toggleCampaignStatus(0);

      const contributionAmount = ethers.parseUnits("100", USDC_DECIMALS);
      await mockUSDC.connect(user1).approve(await fundraising.getAddress(), contributionAmount);

      await expect(
        fundraising.connect(user1).contribute(
          0,
          contributionAmount,
          11111,
          22222,
          33333,
          44444
        )
      ).to.be.revertedWith("Campaign not active");
    });

    it("No debe permitir contribuir más del goal", async function () {
      const contributionAmount = ethers.parseUnits("1100", USDC_DECIMALS); // Más del goal
      await mockUSDC.connect(user1).approve(await fundraising.getAddress(), contributionAmount);

      await expect(
        fundraising.connect(user1).contribute(
          0,
          contributionAmount,
          11111,
          22222,
          33333,
          44444
        )
      ).to.be.revertedWith("Exceeds campaign goal");
    });

    it("Debe permitir múltiples contribuciones del mismo usuario", async function () {
      const contribution1 = ethers.parseUnits("100", USDC_DECIMALS);
      const contribution2 = ethers.parseUnits("50", USDC_DECIMALS);
      
      await mockUSDC.connect(user1).approve(await fundraising.getAddress(), contribution1 + contribution2);

      await fundraising.connect(user1).contribute(0, contribution1, 11111, 22222, 33333, 44444);
      await fundraising.connect(user1).contribute(0, contribution2, 11111, 22222, 33333, 44444);

      expect(await fundraising.getUserContribution(user1.address, 0)).to.equal(contribution1 + contribution2);
      expect(await fundraising.getUserShares(user1.address, 0)).to.equal(contribution1 + contribution2);
    });
  });

  describe("Retiro de Fondos", function () {
    beforeEach(async function () {
      // Crear campaña
      await fundraising.createCampaign(
        "Test Campaign",
        "https://image.com/test.jpg",
        "Descripción",
        "Calle Principal 123, Santiago",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );

      // Obtener ShareToken y registrar usuario
      const campaign = await fundraising.getCampaign(0);
      shareToken = await ethers.getContractAt("ShareTokenEERC20", campaign.shareToken);
      await shareToken.connect(user1).registerPublicKey(12345, 67890);

      // Hacer una contribución
      const contributionAmount = ethers.parseUnits("500", USDC_DECIMALS);
      await mockUSDC.connect(user1).approve(await fundraising.getAddress(), contributionAmount);
      await fundraising.connect(user1).contribute(0, contributionAmount, 11111, 22222, 33333, 44444);
    });

    it("El creador debe poder retirar los fondos", async function () {
      const balanceBefore = await mockUSDC.balanceOf(owner.address);
      const expectedAmount = ethers.parseUnits("500", USDC_DECIMALS);

      const tx = await fundraising.withdrawFunds(0);

      await expect(tx)
        .to.emit(fundraising, "FundsWithdrawn")
        .withArgs(0, owner.address, expectedAmount);

      const balanceAfter = await mockUSDC.balanceOf(owner.address);
      expect(balanceAfter - balanceBefore).to.equal(expectedAmount);

      // Verificar que totalRaised se resetea
      const campaign = await fundraising.getCampaign(0);
      expect(campaign.totalRaised).to.equal(0);
    });

    it("Solo el creador puede retirar fondos", async function () {
      await expect(
        fundraising.connect(user1).withdrawFunds(0)
      ).to.be.revertedWith("Only campaign creator");
    });

    it("No debe permitir retirar si no hay fondos", async function () {
      // Retirar fondos una vez
      await fundraising.withdrawFunds(0);

      // Intentar retirar de nuevo
      await expect(
        fundraising.withdrawFunds(0)
      ).to.be.revertedWith("No funds to withdraw");
    });
  });

  describe("Gestión de Campañas", function () {
    beforeEach(async function () {
      await fundraising.createCampaign(
        "Campaign 1",
        "https://image.com/1.jpg",
        "Descripción 1",
        "Calle Principal 123, Santiago",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );
    });

    it("El creador debe poder pausar/reactivar su campaña", async function () {
      let campaign = await fundraising.getCampaign(0);
      expect(campaign.active).to.be.true;

      const tx = await fundraising.toggleCampaignStatus(0);
      await expect(tx)
        .to.emit(fundraising, "CampaignStatusChanged")
        .withArgs(0, false);

      campaign = await fundraising.getCampaign(0);
      expect(campaign.active).to.be.false;

      // Reactivar
      await fundraising.toggleCampaignStatus(0);
      campaign = await fundraising.getCampaign(0);
      expect(campaign.active).to.be.true;
    });

    it("Solo el creador puede pausar su campaña", async function () {
      await expect(
        fundraising.connect(user1).toggleCampaignStatus(0)
      ).to.be.revertedWith("Only campaign creator");
    });
  });

  describe("Consultas de Información", function () {
    beforeEach(async function () {
      // Crear múltiples campañas
      await fundraising.createCampaign(
        "Campaign 1",
        "https://image.com/1.jpg",
        "Descripción 1",
        "Av. Libertador 456, Valparaíso",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );

      await fundraising.createCampaign(
        "Campaign 2",
        "https://image.com/2.jpg",
        "Descripción 2",
        "Calle Sur 789, Concepción",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );

      // Pausar la segunda campaña
      await fundraising.toggleCampaignStatus(1);
    });

    it("Debe retornar solo campañas activas", async function () {
      const activeCampaigns = await fundraising.getActiveCampaigns();
      expect(activeCampaigns.length).to.equal(1);
      expect(activeCampaigns[0]).to.equal(0);
    });

    it("Debe retornar campañas del creador", async function () {
      const ownerCampaigns = await fundraising.getCampaignsByCreator(owner.address);
      expect(ownerCampaigns.length).to.equal(2);
      expect(ownerCampaigns[0]).to.equal(0);
      expect(ownerCampaigns[1]).to.equal(1);
    });

    it("Debe retornar array vacío si el creador no tiene campañas", async function () {
      const user1Campaigns = await fundraising.getCampaignsByCreator(user1.address);
      expect(user1Campaigns.length).to.equal(0);
    });
  });

  describe("ShareToken eERC20", function () {
    beforeEach(async function () {
      await fundraising.createCampaign(
        "Test Campaign",
        "https://image.com/test.jpg",
        "Descripción",
        "Calle Principal 123, Santiago",
        CAMPAIGN_GOAL,
        ROI,
        AVAILABLE_SHARES
      );

      const campaign = await fundraising.getCampaign(0);
      shareToken = await ethers.getContractAt("ShareTokenEERC20", campaign.shareToken);
    });

    it("Debe tener nombre y símbolo correctos", async function () {
      expect(await shareToken.name()).to.equal("Share - Test Campaign");
      expect(await shareToken.symbol()).to.equal("SH-0");
      expect(await shareToken.decimals()).to.equal(6);
    });

    it("Debe permitir registrar clave pública", async function () {
      const tx = await shareToken.connect(user1).registerPublicKey(12345, 67890);

      await expect(tx)
        .to.emit(shareToken, "UserRegistered")
        .withArgs(user1.address, 12345, 67890);

      expect(await shareToken.isUserRegistered(user1.address)).to.be.true;

      const publicKey = await shareToken.getPublicKey(user1.address);
      expect(publicKey.x).to.equal(12345);
      expect(publicKey.y).to.equal(67890);
    });

    it("No debe permitir registrar clave pública dos veces", async function () {
      await shareToken.connect(user1).registerPublicKey(12345, 67890);

      await expect(
        shareToken.connect(user1).registerPublicKey(11111, 22222)
      ).to.be.revertedWith("User already registered");
    });

    it("Solo el minter puede mintear tokens", async function () {
      await shareToken.connect(user1).registerPublicKey(12345, 67890);

      await expect(
        shareToken.connect(user1).mintEncrypted(user1.address, 11111, 22222, 33333, 44444)
      ).to.be.revertedWith("Only minter can mint");
    });

    it("Debe obtener balance encriptado después del mint", async function () {
      await shareToken.connect(user1).registerPublicKey(12345, 67890);

      // Contribuir para que el contrato Fundraising mintee
      const contributionAmount = ethers.parseUnits("100", USDC_DECIMALS);
      await mockUSDC.connect(user1).approve(await fundraising.getAddress(), contributionAmount);
      await fundraising.connect(user1).contribute(0, contributionAmount, 11111, 22222, 33333, 44444);

      const balance = await shareToken.getEncryptedBalance(user1.address);
      expect(balance.c1x).to.equal(11111);
      expect(balance.c1y).to.equal(22222);
      expect(balance.c2x).to.equal(33333);
      expect(balance.c2y).to.equal(44444);
    });
  });
});

