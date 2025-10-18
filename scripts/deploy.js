const hre = require("hardhat");

async function main() {
  console.log("🚀 Iniciando deployment del sistema de Fundraising...\n");

  // Obtener el deployer
  const [deployer] = await hre.ethers.getSigners();
  console.log("📝 Deployando con la cuenta:", deployer.address);
  console.log("💰 Balance de la cuenta:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)), "ETH\n");

  // 1. Deploy MockUSDC
  console.log("📦 Deployando MockUSDC...");
  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy();
  await mockUSDC.waitForDeployment();
  const mockUSDCAddress = await mockUSDC.getAddress();
  const mockUSDCTxHash = mockUSDC.deploymentTransaction().hash;
  console.log("✅ MockUSDC deployado en:", mockUSDCAddress);
  console.log("🔗 Hash de transacción:", mockUSDCTxHash);

  // Mintear algunos tokens USDC de prueba para el deployer
  const mintAmount = hre.ethers.parseUnits("10000", 6); // 10,000 USDC
  await mockUSDC.mint(deployer.address, mintAmount);
  console.log("💵 Minteados 10,000 mUSDC para el deployer\n");

  // 2. Deploy Fundraising
  console.log("📦 Deployando contrato Fundraising...");
  const Fundraising = await hre.ethers.getContractFactory("Fundraising");
  const fundraising = await Fundraising.deploy(mockUSDCAddress);
  await fundraising.waitForDeployment();
  const fundraisingAddress = await fundraising.getAddress();
  const fundraisingTxHash = fundraising.deploymentTransaction().hash;
  console.log("✅ Fundraising deployado en:", fundraisingAddress);
  console.log("🔗 Hash de transacción:", fundraisingTxHash);

  // 3. Crear campañas de ejemplo
  console.log("\n📦 Creando campañas de ejemplo...");
  
  // Campaña 1: Edificio Comercial Centro
  console.log("Creando campaña 1: Edificio Comercial Centro...");
  const campaign1Tx = await fundraising.createCampaign(
    "Edificio Comercial Centro",
    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80",
    "Edificio de oficinas en zona comercial premium",
    "Santiago Centro, Chile",
    850000000000000, // 850,000,000 USDC (850 millones)
    700, // 7% ROI
    850000000000000 // 850,000,000 shares disponibles
  );
  const campaign1Receipt = await campaign1Tx.wait();
  console.log("✅ Campaña 1 creada - TX:", campaign1Receipt.hash);

  // Campaña 2: Complejo Residencial Moderno
  console.log("Creando campaña 2: Complejo Residencial Moderno...");
  const campaign2Tx = await fundraising.createCampaign(
    "Complejo Residencial Moderno",
    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=80",
    "Edificio residencial de lujo con amenidades",
    "Providencia, Chile",
    1200000000000000, // 1,200,000,000 USDC (1.2 billones)
    830, // 8.3% ROI
    1200000000000000 // 1,200,000,000 shares disponibles
  );
  const campaign2Receipt = await campaign2Tx.wait();
  console.log("✅ Campaña 2 creada - TX:", campaign2Receipt.hash);

  // Campaña 3: Local Comercial Estratégico
  console.log("Creando campaña 3: Local Comercial Estratégico...");
  const campaign3Tx = await fundraising.createCampaign(
    "Local Comercial Estratégico",
    "https://images.unsplash.com/photo-1555636222-cae831e670b3?w=800&q=80",
    "Local en mall con alto flujo de clientes",
    "Las Condes, Chile",
    450000000000000, // 450,000,000 USDC (450 millones)
    980, // 9.8% ROI
    450000000000000 // 450,000,000 shares disponibles
  );
  const campaign3Receipt = await campaign3Tx.wait();
  console.log("✅ Campaña 3 creada - TX:", campaign3Receipt.hash);
  console.log("✅ Todas las campañas creadas exitosamente\n");

  // Resumen
  console.log("\n🎉 Deployment completado exitosamente!\n");
  console.log("📋 Resumen de direcciones:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("MockUSDC:      ", mockUSDCAddress);
  console.log("Fundraising:   ", fundraisingAddress);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  // Información adicional
  console.log("📝 Próximos pasos:");
  console.log("1. Crear una campaña con: fundraising.createCampaign(title, imageLink, description, placeAddress, totalAmount, roi, availableTokens)");
  console.log("2. Los usuarios necesitan aprobar USDC antes de contribuir");
  console.log("3. Los usuarios deben registrar su clave pública en el ShareToken antes de contribuir\n");

  // Guardar direcciones para tests
  return {
    mockUSDC: mockUSDCAddress,
    fundraising: fundraisingAddress,
    deployer: deployer.address
  };
}

// Ejecutar el script
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error durante el deployment:", error);
    process.exit(1);
  });

module.exports = main;

