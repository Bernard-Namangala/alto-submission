const { ethers } = require("hardhat");

async function main() {
    const REPUTATION_NFT_ADDRESS = "0x1F32E3B5C076Fcd2dA966Ad41E15673E071dfDE0";
    const ESCROW_ADDRESS = "0x0397A852526147006c72AcB40807cE61cf688A6A";

    const [signer] = await ethers.getSigners();
    console.log("Signer:", signer.address);

    const nft = await ethers.getContractAt("ReputationNFT", REPUTATION_NFT_ADDRESS);

    const currentOwner = await nft.owner();
    console.log("Current NFT owner:", currentOwner);

    if (currentOwner.toLowerCase() !== signer.address.toLowerCase()) {
        console.error("ERROR: You are not the current owner of ReputationNFT!");
        console.log("You need to use the wallet that deployed ReputationNFT");
        return;
    }

    console.log("Transferring ownership to MNEEEscrow:", ESCROW_ADDRESS);
    const tx = await nft.transferOwnership(ESCROW_ADDRESS);
    console.log("Transaction hash:", tx.hash);
    await tx.wait();

    const newOwner = await nft.owner();
    console.log("✅ New NFT owner:", newOwner);
    console.log("\n🎉 Done! MNEEEscrow can now mint reputation NFTs on milestone approval.");
}

main().catch(console.error);
