const { ethers } = require("hardhat");

/**
 * Production Deployment Script
 * 
 * Deploys ReputationNFT and MNEEEscrow in the correct order,
 * then grants MINTER_ROLE to the escrow contract.
 */
async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with:", deployer.address);
    console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");

    // 1. Get MNEE token address (should already be deployed)
    const MNEE_TOKEN = process.env.MNEE_TOKEN_ADDRESS;
    if (!MNEE_TOKEN) {
        console.error("ERROR: Set MNEE_TOKEN_ADDRESS in your .env file");
        return;
    }
    console.log("\n1. Using MNEE Token:", MNEE_TOKEN);

    // 2. Deploy ReputationNFT
    console.log("\n2. Deploying ReputationNFT...");
    const ReputationNFT = await ethers.getContractFactory("ReputationNFT");
    const reputationNFT = await ReputationNFT.deploy();
    await reputationNFT.waitForDeployment();
    const nftAddress = await reputationNFT.getAddress();
    console.log("   ReputationNFT deployed to:", nftAddress);

    // 3. Deploy MNEEEscrow
    console.log("\n3. Deploying MNEEEscrow...");
    const MNEEEscrow = await ethers.getContractFactory("MNEEEscrow");
    const escrow = await MNEEEscrow.deploy(
        MNEE_TOKEN,      // MNEE token address
        nftAddress,      // ReputationNFT address
        deployer.address // AI agent address (can be changed later)
    );
    await escrow.waitForDeployment();
    const escrowAddress = await escrow.getAddress();
    console.log("   MNEEEscrow deployed to:", escrowAddress);

    // 4. Grant MINTER_ROLE to MNEEEscrow on ReputationNFT
    console.log("\n4. Granting MINTER_ROLE to MNEEEscrow...");
    const MINTER_ROLE = await reputationNFT.MINTER_ROLE();
    const grantTx = await reputationNFT.grantRole(MINTER_ROLE, escrowAddress);
    await grantTx.wait();
    console.log("   ✅ MNEEEscrow can now mint reputation NFTs");

    // 5. Verify roles
    const hasMinterRole = await reputationNFT.hasRole(MINTER_ROLE, escrowAddress);
    console.log("   Escrow has MINTER_ROLE:", hasMinterRole);

    // Summary
    console.log("\n" + "=".repeat(50));
    console.log("DEPLOYMENT SUMMARY");
    console.log("=".repeat(50));
    console.log("MNEE Token:       ", MNEE_TOKEN);
    console.log("ReputationNFT:    ", nftAddress);
    console.log("MNEEEscrow:       ", escrowAddress);
    console.log("AI Agent:         ", deployer.address);
    console.log("\n📋 Update your .env files with these addresses!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
