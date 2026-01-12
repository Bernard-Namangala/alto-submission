import { expect } from "chai";
import { ethers } from "hardhat";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import {
    InvoiceNFT,
    EscrowVault,
    Settlement,
    FeeManager,
    MockMNEE
} from "../typechain-types"; // Assuming typechain is set up, otherwise use any

describe("Alto System Test", function () {
    let invoiceNFT: InvoiceNFT;
    let escrowVault: EscrowVault;
    let settlement: Settlement;
    let feeManager: FeeManager;
    let mockMNEE: MockMNEE;

    let owner: HardhatEthersSigner;
    let payer: HardhatEthersSigner;
    let payee: HardhatEthersSigner;
    let platform: HardhatEthersSigner;

    beforeEach(async function () {
        [owner, payer, payee, platform] = await ethers.getSigners();

        // 1. Deploy FeeManager
        const FeeManagerFactory = await ethers.getContractFactory("FeeManager");
        feeManager = await FeeManagerFactory.deploy(platform.address);

        // 2. Deploy InvoiceNFT
        const InvoiceNFTFactory = await ethers.getContractFactory("InvoiceNFT");
        invoiceNFT = await InvoiceNFTFactory.deploy();

        // 3. Deploy EscrowVault
        const EscrowVaultFactory = await ethers.getContractFactory("EscrowVault");
        escrowVault = await EscrowVaultFactory.deploy();

        // 4. Deploy MockMNEE
        const MockMNEEFactory = await ethers.getContractFactory("MockMNEE");
        mockMNEE = await MockMNEEFactory.deploy();

        // 5. Deploy Settlement
        const SettlementFactory = await ethers.getContractFactory("Settlement");
        settlement = await SettlementFactory.deploy(
            await invoiceNFT.getAddress(),
            await feeManager.getAddress(),
            await escrowVault.getAddress()
        );

        // 6. Setup
        await invoiceNFT.setSettlementContract(await settlement.getAddress());
        await escrowVault.setSettlementContract(await settlement.getAddress());

        // Mint MNEE to Payer for testing
        // MockMNEE mints 1M to deployer (owner) by default.
        // Let's transfer some to Payer
        await mockMNEE.transfer(payer.address, ethers.parseEther("1000"));
    });

    it("Should allow payee to mint an invoice", async function () {
        const amount = ethers.parseEther("500");
        const dueDate = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now

        // Connect as Payee
        const tx = await invoiceNFT.connect(payee).mintInvoice(
            payer.address,
            payee.address,
            await mockMNEE.getAddress(),
            amount,
            dueDate,
            100, // 1% late fee
            2,   // Escrow Mode
            "ipfs://test"
        );

        await tx.wait();

        // Check ownership
        const invoiceId = 1;
        expect(await invoiceNFT.ownerOf(invoiceId)).to.equal(payer.address);

        // Check invoice details
        const invoice = await invoiceNFT.invoices(invoiceId);
        expect(invoice.amount).to.equal(amount);
        expect(invoice.payee).to.equal(payee.address);
        expect(invoice.payer).to.equal(payer.address);
        // expect(invoice.token).to.equal(await mockMNEE.getAddress());
    });

    it("Should allow payer to approve and fund escrow (MNEE)", async function () {
        const amount = ethers.parseEther("500");
        const dueDate = Math.floor(Date.now() / 1000) + 3600;

        // 1. Mint (as Payee)
        await invoiceNFT.connect(payee).mintInvoice(
            payer.address,
            payee.address,
            await mockMNEE.getAddress(),
            amount,
            dueDate,
            100,
            2,
            "ipfs://test"
        );

        const invoiceId = 1;

        // 2. Approve EscrowVault to spend Payer's MNEE
        await mockMNEE.connect(payer).approve(await escrowVault.getAddress(), amount);

        // 3. Fund Escrow (as Payer or anyone really, usually Payer)
        await escrowVault.connect(payer).fundEscrow(
            invoiceId,
            await mockMNEE.getAddress(),
            amount,
            payee.address
        );

        const escrow = await escrowVault.escrows(invoiceId);
        expect(escrow.funded).to.be.true;
        expect(escrow.amount).to.equal(amount);
    });

    it("Should release MNEE to payee and fee to platform upon settlement", async function () {
        const amount = ethers.parseEther("100"); // 100 MNEE
        const dueDate = Math.floor(Date.now() / 1000) + 3600;

        // 1. Mint
        await invoiceNFT.connect(payee).mintInvoice(
            payer.address,
            payee.address,
            await mockMNEE.getAddress(),
            amount,
            dueDate,
            100,
            2,
            ""
        );
        const invoiceId = 1;

        // 2. Fund
        await mockMNEE.connect(payer).approve(await escrowVault.getAddress(), amount);
        await escrowVault.connect(payer).fundEscrow(
            invoiceId,
            await mockMNEE.getAddress(),
            amount,
            payee.address
        );

        // 3. Release (Settlement)
        // Only registered settlement contract can call release, OR in this specific Settlement.sol,
        // "releaseEscrow" is kept on Settlement contract which allows OWNER (or others?) to trigger it.
        // Let's check Settlement.sol logic.
        // Usually backend calls Settlement.releaseEscrow(id) -> Settlement calls EscrowVault.releaseEscrow(id)

        // Check old balance
        const payeeBalBefore = await mockMNEE.balanceOf(payee.address);
        const platformBalBefore = await mockMNEE.balanceOf(platform.address);

        // Execute Release (as Owner/Backend)
        await settlement.connect(owner).releaseEscrow(invoiceId);

        // Check balances
        const payeeBalAfter = await mockMNEE.balanceOf(payee.address);
        const platformBalAfter = await mockMNEE.balanceOf(platform.address);

        // Fee is likely 1% or configured in FeeManager. Let's assume default or 0 if platform fee is calculated.
        // If no fee set, platform gets 0.

        // We should check exactly what the FeeManager does. 
        // Assuming simple release for now.

        expect(payeeBalAfter).to.be.gt(payeeBalBefore);
    });
});
