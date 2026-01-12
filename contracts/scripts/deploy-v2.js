const { ethers } = require("hardhat");

/**
 * Deploy MNEEEscrowV2 - Meta-Transaction Enabled Escrow
 * 
 * Deploys:
 * 1. ReputationNFT (with AccessControl)
 * 2. MNEEEscrowV2 (with EIP-712 meta-transactions + platform fee)
 * 
 * Then grants MINTER_ROLE to the escrow contract.
 */
async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("\n🚀 MNEEEscrowV2 Deployment Script");
    console.log("=".repeat(50));
    console.log("Deployer:", deployer.address);
    console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");

    // 1. Get MNEE token address (should already be deployed)
    const MNEE_TOKEN = process.env.MNEE_TOKEN_ADDRESS;
    if (!MNEE_TOKEN) {
        console.error("\n❌ ERROR: Set MNEE_TOKEN_ADDRESS in your .env file");
        console.log("Example: MNEE_TOKEN_ADDRESS=0x...");
        return;
    }
    console.log("\n📦 1. Using MNEE Token:", MNEE_TOKEN);

    // 2. Get or use deployer as platform wallet
    const PLATFORM_WALLET = process.env.PLATFORM_WALLET || deployer.address;
    console.log("   Platform Wallet:", PLATFORM_WALLET);

    // 3. Deploy ReputationNFT (with AccessControl)
    console.log("\n📦 2. Deploying ReputationNFT...");
    const ReputationNFT = await ethers.getContractFactory("ReputationNFT");
    const reputationNFT = await ReputationNFT.deploy();
    await reputationNFT.waitForDeployment();
    const nftAddress = await reputationNFT.getAddress();
    console.log("   ✅ ReputationNFT deployed:", nftAddress);

    // 4. Deploy MNEEEscrowV2
    console.log("\n📦 3. Deploying MNEEEscrowV2...");
    const MNEEEscrowV2 = await ethers.getContractFactory("MNEEEscrowV2");
    const escrow = await MNEEEscrowV2.deploy(
        MNEE_TOKEN,       // MNEE token address
        nftAddress,       // ReputationNFT address  
        PLATFORM_WALLET   // Platform wallet for fees
    );
    await escrow.waitForDeployment();
    const escrowAddress = await escrow.getAddress();
    console.log("   ✅ MNEEEscrowV2 deployed:", escrowAddress);

    // 5. Grant MINTER_ROLE to MNEEEscrowV2 on ReputationNFT
    console.log("\n🔐 4. Granting MINTER_ROLE to MNEEEscrowV2...");
    const MINTER_ROLE = await reputationNFT.MINTER_ROLE();
    const grantTx = await reputationNFT.grantRole(MINTER_ROLE, escrowAddress);
    await grantTx.wait();
    console.log("   ✅ Escrow can now mint reputation NFTs");

    // 6. Set AI Agent (using env or deployer)
    const AI_AGENT = process.env.AI_AGENT_ADDRESS || deployer.address;
    console.log("\n🤖 5. Setting AI Agent...");
    const agentTx = await escrow.setAIAgent(AI_AGENT);
    await agentTx.wait();
    console.log("   ✅ AI Agent set to:", AI_AGENT);

    // 7. Verify configuration
    console.log("\n🔍 6. Verifying deployment...");
    const platformFee = await escrow.platformFeeBps();
    const platformWallet = await escrow.platformWallet();
    const aiAgent = await escrow.aiAgent();
    const hasMinterRole = await reputationNFT.hasRole(MINTER_ROLE, escrowAddress);

    console.log("   Platform Fee:", Number(platformFee) / 100, "%");
    console.log("   Platform Wallet:", platformWallet);
    console.log("   AI Agent:", aiAgent);
    console.log("   Escrow has MINTER_ROLE:", hasMinterRole);

    // Summary
    console.log("\n" + "=".repeat(50));
    console.log("📋 DEPLOYMENT COMPLETE!");
    console.log("=".repeat(50));
    console.log("\n🔑 Contract Addresses:");
    console.log(`   MNEE Token:        ${MNEE_TOKEN}`);
    console.log(`   ReputationNFT:     ${nftAddress}`);
    console.log(`   MNEEEscrowV2:      ${escrowAddress}`);

    console.log("\n📝 Add to your .env files:\n");
    console.log("# Backend (.env)");
    console.log(`ESCROW_V2_ADDRESS=${escrowAddress}`);
    console.log(`REPUTATION_NFT_ADDRESS=${nftAddress}`);
    console.log(`AI_AGENT_ADDRESS=${AI_AGENT}`);
    console.log("");
    console.log("# Frontend (.env.local)");
    console.log(`NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS=${escrowAddress}`);
    console.log("");

    // Verify on Etherscan if API key is set
    if (process.env.ETHERSCAN_API_KEY) {
        console.log("\n🔎 To verify contracts on Etherscan:");
        console.log(`npx hardhat verify --network sepolia ${nftAddress}`);
        console.log(`npx hardhat verify --network sepolia ${escrowAddress} "${MNEE_TOKEN}" "${nftAddress}" "${PLATFORM_WALLET}"`);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
