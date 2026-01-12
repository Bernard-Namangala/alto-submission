import hre from "hardhat";

async function main() {
    // Config
    const PAYER = "0xdF002bb2c86DcBceBcB815F818BC3848dc6970EE";
    const SETTLEMENT_ADDRESS = "0xDB11686531FAcFE00352CF7a39179650E283f815";
    const TOKEN_ADDRESS = "0xcB39BA4ca45b44F25Bfa6C7500C13C32DDF27650"; // MockMNEE
    const INVOICE_AMOUNT = hre.ethers.parseUnits("20", 18); // 20.0 Tokens

    const Token = await hre.ethers.getContractAt("IERC20", TOKEN_ADDRESS);

    console.log("--- Verification Report ---");
    console.log("Payer:", PAYER);
    console.log("Token:", TOKEN_ADDRESS);
    console.log("Settlement:", SETTLEMENT_ADDRESS);
    console.log("Invoice Amount:", hre.ethers.formatUnits(INVOICE_AMOUNT, 18));

    // 1. Check Balance
    const balance = await Token.balanceOf(PAYER);
    console.log("Payer Balance:", hre.ethers.formatUnits(balance, 18));

    if (balance < INVOICE_AMOUNT) {
        console.error("❌ FAILURE: Insufficient Balance!");
    } else {
        console.log("✅ Balance: OK");
    }

    // 2. Check Allowance
    const allowance = await Token.allowance(PAYER, SETTLEMENT_ADDRESS);
    console.log("Allowance (Payer -> Settlement):", hre.ethers.formatUnits(allowance, 18));

    if (allowance < INVOICE_AMOUNT) {
        console.error("❌ FAILURE: Insufficient Allowance!");
    } else {
        console.log("✅ Allowance: OK");
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
