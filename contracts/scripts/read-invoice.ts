import hre from "hardhat";

async function main() {
    const INVOICE_NFT_ADDRESS = "0xbe63c338b5CbfFc46cA3DABFD7e443e964CB3c30";
    const InvoiceNFT = await hre.ethers.getContractAt("InvoiceNFT", INVOICE_NFT_ADDRESS);

    console.log("Reading Invoice #1...");
    const invoice = await InvoiceNFT.invoices(1);

    console.log("Amount:", invoice.amount.toString());
    console.log("Token:", invoice.token);
    console.log("Payer:", invoice.payer);
    console.log("Payee:", invoice.payee);
    console.log("Status:", invoice.status); // 0=Unpaid, 1=Paid, 2=Cancelled
    console.log("Mode:", invoice.mode);     // 0=PayNow, 1=Allowance, 2=Escrow
    console.log("EscrowFunded:", invoice.escrowFunded);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
