import hre from "hardhat";

async function main() {
    const PAYER = "0xdF002bb2c86DcBceBcB815F818BC3848dc6970EE"; // The address from the error log
    const TOKEN_ADDRESS = "0xcB39BA4ca45b44F25Bfa6C7500C13C32DDF27650"; // MockMNEE
    const AMOUNT = hre.ethers.parseUnits("1000", 18); // 1000 Tokens

    console.log(`Minting 1000 MNEE to ${PAYER}...`);

    // Attach to Token Contract
    const Token = await hre.ethers.getContractAt("MockMNEE", TOKEN_ADDRESS);

    // Mint
    const tx = await Token.mint(PAYER, AMOUNT);
    console.log("Tx Sent:", tx.hash);

    await tx.wait();
    console.log("✅ Minted Successfully!");

    // Check new balance
    const balance = await Token.balanceOf(PAYER);
    console.log("New Balance:", hre.ethers.formatUnits(balance, 18), "MNEE");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
