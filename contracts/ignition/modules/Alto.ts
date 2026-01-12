import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

/**
 * Alto Smart Contracts Deployment
 * 
 * For Production (Mainnet):
 *   - Use MNEE token: 0x8ccedbAe4916b79da7F3F612EfB2EB93A2bFD6cF
 * 
 * For Testing (Sepolia):
 *   - Deploy TestUSDC first
 *   - Use TestUSDC address as acceptedToken
 */

const AltoModule = buildModule("AltoModule", (m) => {
    // Configuration
    const platformFeeRate = m.getParameter("platformFeeRate", 250); // 2.5%
    const platformWallet = m.getParameter("platformWallet", "0x0000000000000000000000000000000000000000");

    // For Sepolia testing - deploy test token
    const useTestToken = m.getParameter("useTestToken", true);

    let acceptedToken;

    if (useTestToken) {
        // Deploy Test USDC for Sepolia
        const testUSDC = m.contract("TestUSDC");
        acceptedToken = testUSDC;
    } else {
        // Use MNEE on mainnet
        const mneeAddress = "0x8ccedbAe4916b79da7F3F612EfB2EB93A2bFD6cF";
        acceptedToken = m.contractAt("IERC20", mneeAddress);
    }

    // 1. Deploy FeeManager
    const feeManager = m.contract("FeeManager", [platformFeeRate, platformWallet]);

    // 2. Deploy InvoiceNFT
    const invoiceNFT = m.contract("InvoiceNFT");

    // 3. Deploy EscrowVault
    const escrowVault = m.contract("EscrowVault", [acceptedToken]);

    // 4. Deploy Settlement
    const settlement = m.contract("Settlement", [
        invoiceNFT,
        feeManager,
        escrowVault
    ]);

    // 5. Configure contracts
    m.call(invoiceNFT, "setSettlementContract", [settlement]);
    m.call(escrowVault, "setSettlementContract", [settlement]);

    return {
        testToken: useTestToken ? acceptedToken : null,
        feeManager,
        invoiceNFT,
        escrowVault,
        settlement
    };
});

export default AltoModule;
