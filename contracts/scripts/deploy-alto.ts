import hre from "hardhat";

async function main() {
    console.log("🚀 Deploying Alto contracts to Sepolia...\n");

    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying with account:", deployer.address);
    console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString(), "\n");

    // 1. Deploy FeeManager
    console.log("📝 Deploying FeeManager...");
    const platformWallet = deployer.address;  // Use deployer as platform wallet for now
    const FeeManager = await hre.ethers.getContractFactory("FeeManager");
    const feeManager = await FeeManager.deploy(platformWallet);
    await feeManager.waitForDeployment();
    const feeManagerAddress = await feeManager.getAddress();
    console.log("✅ FeeManager deployed to:", feeManagerAddress, "\n");

    // 2. Deploy InvoiceNFT
    console.log("📝 Deploying InvoiceNFT...");
    const InvoiceNFT = await hre.ethers.getContractFactory("InvoiceNFT");
    const invoiceNFT = await InvoiceNFT.deploy();
    await invoiceNFT.waitForDeployment();
    const invoiceNFTAddress = await invoiceNFT.getAddress();
    console.log("✅ InvoiceNFT deployed to:", invoiceNFTAddress, "\n");

    // 3. Deploy EscrowVault
    console.log("📝 Deploying EscrowVault...");
    const EscrowVault = await hre.ethers.getContractFactory("EscrowVault");
    const escrowVault = await EscrowVault.deploy();
    await escrowVault.waitForDeployment();
    const escrowVaultAddress = await escrowVault.getAddress();
    console.log("✅ EscrowVault deployed to:", escrowVaultAddress, "\n");

    // 4. Deploy MockMNEE (for testing)
    console.log("📝 Deploying MockMNEE...");
    const MockMNEE = await hre.ethers.getContractFactory("MockMNEE");
    const mockMNEE = await MockMNEE.deploy();
    await mockMNEE.waitForDeployment();
    const mockMNEEAddress = await mockMNEE.getAddress();
    console.log("✅ MockMNEE deployed to:", mockMNEEAddress, "\n");

    // 5. Deploy Settlement
    console.log("📝 Deploying Settlement...");
    const Settlement = await hre.ethers.getContractFactory("Settlement");
    const settlement = await Settlement.deploy(
        invoiceNFTAddress,
        feeManagerAddress,
        escrowVaultAddress
    );
    await settlement.waitForDeployment();
    const settlementAddress = await settlement.getAddress();
    console.log("✅ Settlement deployed to:", settlementAddress, "\n");

    // 5. Configure contracts
    console.log("⚙️  Configuring contracts...");

    await invoiceNFT.setSettlementContract(settlementAddress);
    console.log("✓ InvoiceNFT.setSettlementContract");

    await escrowVault.setSettlementContract(settlementAddress);
    console.log("✓ EscrowVault.setSettlementContract\n");

    // Summary
    console.log("🎉 All contracts deployed successfully!\n");
    console.log("====================================");
    console.log("📋 Contract Addresses:");
    console.log("====================================");
    console.log("FeeManager:    ", feeManagerAddress);
    console.log("InvoiceNFT:    ", invoiceNFTAddress);
    console.log("EscrowVault:   ", escrowVaultAddress);
    console.log("MockMNEE:      ", mockMNEEAddress);
    console.log("Settlement:    ", settlementAddress);
    console.log("====================================\n");

    console.log("💡 Next steps:");
    console.log("1. Update backend/.env with these addresses");
    console.log("2. Update frontend/.env.local with these addresses");
    console.log("3. Verify contracts on Etherscan");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
