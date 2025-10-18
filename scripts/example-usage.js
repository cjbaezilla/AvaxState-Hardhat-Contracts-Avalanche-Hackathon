const hre = require("hardhat");

/**
 * Script de ejemplo que demuestra el flujo completo del sistema de fundraising
 * - Deploy de contratos
 * - Creación de campaña
 * - Registro de usuario y contribución
 * - Retiro de fondos
 */
async function main() {
  console.log("🎯 Ejemplo de uso del sistema de Fundraising\n");

  // Obtener signers
  const [owner, user1, user2] = await hre.ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log("   Owner:", owner.address);
  console.log("   User1:", user1.address);
  console.log("   User2:", user2.address);
  console.log("");

  // ============================================
  // 1. DEPLOYMENT
  // ============================================
  console.log("📦 PASO 1: Deployando contratos...\n");

  // Deploy MockUSDC
  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy();
  await mockUSDC.waitForDeployment();
  const mockUSDCAddress = await mockUSDC.getAddress();
  console.log("✅ MockUSDC:", mockUSDCAddress);

  // Deploy Fundraising
  const Fundraising = await hre.ethers.getContractFactory("Fundraising");
  const fundraising = await Fundraising.deploy(mockUSDCAddress);
  await fundraising.waitForDeployment();
  const fundraisingAddress = await fundraising.getAddress();
  console.log("✅ Fundraising:", fundraisingAddress);
  console.log("");

  // ============================================
  // 2. MINTEAR USDC PARA USUARIOS
  // ============================================
  console.log("💵 PASO 2: Minteando USDC para usuarios...\n");

  const usdcAmount = hre.ethers.parseUnits("5000", 6); // 5,000 USDC
  await mockUSDC.mint(user1.address, usdcAmount);
  await mockUSDC.mint(user2.address, usdcAmount);

  console.log("✅ User1 recibió 5,000 mUSDC");
  console.log("✅ User2 recibió 5,000 mUSDC");
  console.log("");

  // ============================================
  // 3. CREAR CAMPAÑA
  // ============================================
  console.log("🎪 PASO 3: Creando campaña de fundraising...\n");

  const campaignGoal = hre.ethers.parseUnits("10000", 6); // 10,000 USDC
  const availableShares = hre.ethers.parseUnits("10000", 6); // 10,000 shares
  const roi = 1500; // 15%

  const tx = await fundraising.createCampaign(
    "Proyecto Innovador DeFi",
    "https://ejemplo.com/proyecto.jpg",
    "Un proyecto revolucionario que cambiará las finanzas descentralizadas...",
    "Av. Providencia 1234, Santiago, Chile",
    campaignGoal,
    roi,
    availableShares
  );

  const receipt = await tx.wait();
  console.log("✅ Campaña creada con ID: 0");
  
  const campaign = await fundraising.getCampaign(0);
  console.log("   Título:", campaign.title);
  console.log("   Meta:", hre.ethers.formatUnits(campaign.totalAmount, 6), "USDC");
  console.log("   ROI:", Number(campaign.roi) / 100, "%");
  console.log("   ShareToken:", campaign.shareToken);
  console.log("");

  // Obtener el contrato del ShareToken
  const shareToken = await hre.ethers.getContractAt("ShareTokenEERC20", campaign.shareToken);

  // ============================================
  // 4. REGISTRAR CLAVES PÚBLICAS
  // ============================================
  console.log("🔐 PASO 4: Registrando claves públicas eERC20...\n");

  // En producción, estas coordenadas se generarían usando el SDK de eERC20
  // Aquí usamos valores ficticios para demostración
  await shareToken.connect(user1).registerPublicKey(
    BigInt("12345678901234567890"),
    BigInt("98765432109876543210")
  );
  console.log("✅ User1 registró su clave pública");

  await shareToken.connect(user2).registerPublicKey(
    BigInt("11111111111111111111"),
    BigInt("22222222222222222222")
  );
  console.log("✅ User2 registró su clave pública");
  console.log("");

  // ============================================
  // 5. CONTRIBUCIONES
  // ============================================
  console.log("💰 PASO 5: Usuarios contribuyendo a la campaña...\n");

  // User1 contribuye 1,000 USDC
  const contribution1 = hre.ethers.parseUnits("1000", 6);
  await mockUSDC.connect(user1).approve(fundraisingAddress, contribution1);
  
  // Coordenadas encriptadas ficticias (en producción, usar eERC SDK)
  await fundraising.connect(user1).contribute(
    0,
    contribution1,
    BigInt("111111"),
    BigInt("222222"),
    BigInt("333333"),
    BigInt("444444")
  );
  
  console.log("✅ User1 contribuyó 1,000 USDC");
  console.log("   Shares recibidos:", hre.ethers.formatUnits(await fundraising.getUserShares(user1.address, 0), 6));

  // User2 contribuye 2,500 USDC
  const contribution2 = hre.ethers.parseUnits("2500", 6);
  await mockUSDC.connect(user2).approve(fundraisingAddress, contribution2);
  
  await fundraising.connect(user2).contribute(
    0,
    contribution2,
    BigInt("555555"),
    BigInt("666666"),
    BigInt("777777"),
    BigInt("888888")
  );
  
  console.log("✅ User2 contribuyó 2,500 USDC");
  console.log("   Shares recibidos:", hre.ethers.formatUnits(await fundraising.getUserShares(user2.address, 0), 6));
  console.log("");

  // ============================================
  // 6. VERIFICAR ESTADO DE LA CAMPAÑA
  // ============================================
  console.log("📊 PASO 6: Estado actual de la campaña...\n");

  const updatedCampaign = await fundraising.getCampaign(0);
  const totalRaisedNum = Number(hre.ethers.formatUnits(updatedCampaign.totalRaised, 6));
  const goalNum = Number(hre.ethers.formatUnits(campaignGoal, 6));
  console.log("   Total recaudado:", totalRaisedNum, "USDC");
  console.log("   Progreso:", (totalRaisedNum / goalNum * 100).toFixed(2), "%");
  console.log("   Estado:", updatedCampaign.active ? "Activa" : "Pausada");
  console.log("");

  // ============================================
  // 7. CONSULTAR BALANCES ENCRIPTADOS
  // ============================================
  console.log("🔒 PASO 7: Balances encriptados en ShareToken...\n");

  const balance1 = await shareToken.getEncryptedBalance(user1.address);
  console.log("   User1 balance encriptado:");
  console.log("     c1x:", balance1.c1x.toString());
  console.log("     c1y:", balance1.c1y.toString());
  console.log("     c2x:", balance1.c2x.toString());
  console.log("     c2y:", balance1.c2y.toString());
  console.log("");

  // ============================================
  // 8. RETIRAR FONDOS (OWNER)
  // ============================================
  console.log("💸 PASO 8: Owner retirando fondos...\n");

  const ownerBalanceBefore = await mockUSDC.balanceOf(owner.address);
  await fundraising.withdrawFunds(0);
  const ownerBalanceAfter = await mockUSDC.balanceOf(owner.address);
  
  const withdrawn = ownerBalanceAfter - ownerBalanceBefore;
  console.log("✅ Owner retiró:", hre.ethers.formatUnits(withdrawn, 6), "USDC");
  console.log("");

  // ============================================
  // 9. RESUMEN FINAL
  // ============================================
  console.log("📈 RESUMEN FINAL\n");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("Campaña ID:        0");
  console.log("Nombre:            Proyecto Innovador DeFi");
  console.log("Meta:              10,000 USDC");
  console.log("Recaudado:         3,500 USDC (35%)");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("Participantes:");
  console.log("  - User1:         1,000 USDC → 1,000 shares");
  console.log("  - User2:         2,500 USDC → 2,500 shares");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("Fondos retirados:  3,500 USDC");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  console.log("✨ Ejemplo completado exitosamente!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });

