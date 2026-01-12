import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { MNEEEscrow, ReputationNFT, MockMNEE } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("MNEEEscrow", function () {
    // Fixture to deploy contracts
    async function deployContractsFixture() {
        const [owner, client, freelancer, arbiter, aiAgent] = await ethers.getSigners();

        // Deploy MockMNEE
        const MockMNEE = await ethers.getContractFactory("MockMNEE");
        const mneeToken = await MockMNEE.deploy();

        // Deploy ReputationNFT
        const ReputationNFT = await ethers.getContractFactory("ReputationNFT");
        const reputationNFT = await ReputationNFT.deploy();

        // Deploy MNEEEscrow
        const MNEEEscrow = await ethers.getContractFactory("MNEEEscrow");
        const escrow = await MNEEEscrow.deploy(
            await mneeToken.getAddress(),
            await reputationNFT.getAddress()
        );

        // Transfer ReputationNFT ownership to Escrow
        await reputationNFT.transferOwnership(await escrow.getAddress());

        // Set AI agent
        await escrow.setAIAgent(aiAgent.address);

        // Mint tokens to client
        const depositAmount = ethers.parseEther("100");
        await mneeToken.mint(client.address, depositAmount);

        // Approve escrow to spend client's tokens
        await mneeToken.connect(client).approve(await escrow.getAddress(), depositAmount);

        return { escrow, mneeToken, reputationNFT, owner, client, freelancer, arbiter, aiAgent, depositAmount };
    }

    describe("Deployment", function () {
        it("Should set the correct MNEE token address", async function () {
            const { escrow, mneeToken } = await loadFixture(deployContractsFixture);
            expect(await escrow.mneeToken()).to.equal(await mneeToken.getAddress());
        });

        it("Should set the correct ReputationNFT address", async function () {
            const { escrow, reputationNFT } = await loadFixture(deployContractsFixture);
            expect(await escrow.reputationNFT()).to.equal(await reputationNFT.getAddress());
        });

        it("Should set the correct owner", async function () {
            const { escrow, owner } = await loadFixture(deployContractsFixture);
            expect(await escrow.owner()).to.equal(owner.address);
        });
    });

    describe("Project Management", function () {
        it("Should create a project", async function () {
            const { escrow, client, freelancer, arbiter } = await loadFixture(deployContractsFixture);

            await expect(escrow.connect(client).createProject(freelancer.address, arbiter.address))
                .to.emit(escrow, "ProjectCreated")
                .withArgs(1, client.address, freelancer.address, arbiter.address);

            const project = await escrow.getProject(1);
            expect(project.client).to.equal(client.address);
            expect(project.freelancer).to.equal(freelancer.address);
            expect(project.arbiter).to.equal(arbiter.address);
            expect(project.isActive).to.be.true;
        });

        it("Should revert if freelancer is zero address", async function () {
            const { escrow, client, arbiter } = await loadFixture(deployContractsFixture);
            await expect(
                escrow.connect(client).createProject(ethers.ZeroAddress, arbiter.address)
            ).to.be.revertedWith("Invalid freelancer");
        });

        it("Should revert if client tries to be freelancer", async function () {
            const { escrow, client, arbiter } = await loadFixture(deployContractsFixture);
            await expect(
                escrow.connect(client).createProject(client.address, arbiter.address)
            ).to.be.revertedWith("Client cannot be freelancer");
        });
    });

    describe("Milestone Management", function () {
        async function createProjectFixture() {
            const fixture = await loadFixture(deployContractsFixture);
            const { escrow, client, freelancer, arbiter } = fixture;

            await escrow.connect(client).createProject(freelancer.address, arbiter.address);
            const deadline = Math.floor(Date.now() / 1000) + 86400; // 1 day from now

            return { ...fixture, projectId: 1, deadline };
        }

        it("Should add a milestone", async function () {
            const { escrow, client, depositAmount, projectId, deadline } = await loadFixture(createProjectFixture);

            await expect(escrow.connect(client).addMilestone(projectId, depositAmount, "Build homepage", deadline))
                .to.emit(escrow, "MilestoneAdded")
                .withArgs(1, projectId, depositAmount);

            const milestone = await escrow.getMilestone(1);
            expect(milestone.amount).to.equal(depositAmount);
            expect(milestone.description).to.equal("Build homepage");
            expect(milestone.status).to.equal(0); // Pending
        });

        it("Should revert if non-client adds milestone", async function () {
            const { escrow, freelancer, depositAmount, projectId, deadline } = await loadFixture(createProjectFixture);

            await expect(
                escrow.connect(freelancer).addMilestone(projectId, depositAmount, "Build homepage", deadline)
            ).to.be.revertedWith("Not the client");
        });

        it("Should fund a milestone", async function () {
            const { escrow, client, mneeToken, depositAmount, projectId, deadline } = await loadFixture(createProjectFixture);

            await escrow.connect(client).addMilestone(projectId, depositAmount, "Build homepage", deadline);

            await expect(escrow.connect(client).fundMilestone(1))
                .to.emit(escrow, "MilestoneFunded")
                .withArgs(1, depositAmount);

            // Check escrow balance
            expect(await mneeToken.balanceOf(await escrow.getAddress())).to.equal(depositAmount);
        });
    });

    describe("Milestone Submission & Verification", function () {
        async function fundedMilestoneFixture() {
            const fixture = await loadFixture(deployContractsFixture);
            const { escrow, client, freelancer, arbiter, depositAmount } = fixture;

            await escrow.connect(client).createProject(freelancer.address, arbiter.address);
            const deadline = Math.floor(Date.now() / 1000) + 86400;
            await escrow.connect(client).addMilestone(1, depositAmount, "Build homepage", deadline);
            await escrow.connect(client).fundMilestone(1);

            return { ...fixture, milestoneId: 1 };
        }

        it("Should allow freelancer to submit milestone", async function () {
            const { escrow, freelancer, milestoneId } = await loadFixture(fundedMilestoneFixture);

            await expect(escrow.connect(freelancer).submitMilestone(milestoneId))
                .to.emit(escrow, "MilestoneSubmitted")
                .withArgs(milestoneId);

            const milestone = await escrow.getMilestone(milestoneId);
            expect(milestone.status).to.equal(2); // Submitted
        });

        it("Should auto-approve when AI score >= 90", async function () {
            const { escrow, freelancer, aiAgent, mneeToken, reputationNFT, depositAmount, milestoneId } =
                await loadFixture(fundedMilestoneFixture);

            await escrow.connect(freelancer).submitMilestone(milestoneId);

            // Record verification with score >= 90
            await expect(escrow.connect(aiAgent).recordVerification(milestoneId, 95))
                .to.emit(escrow, "MilestoneApproved")
                .and.to.emit(escrow, "ReputationNFTMinted");

            const milestone = await escrow.getMilestone(milestoneId);
            expect(milestone.status).to.equal(4); // Approved
            expect(milestone.aiScore).to.equal(95);

            // Check freelancer received funds
            expect(await mneeToken.balanceOf(freelancer.address)).to.equal(depositAmount);

            // Check reputation NFT was minted
            expect(await reputationNFT.balanceOf(freelancer.address)).to.equal(1);
        });

        it("Should flag for review when AI score 50-89", async function () {
            const { escrow, freelancer, aiAgent, milestoneId } = await loadFixture(fundedMilestoneFixture);

            await escrow.connect(freelancer).submitMilestone(milestoneId);

            await expect(escrow.connect(aiAgent).recordVerification(milestoneId, 75))
                .to.emit(escrow, "MilestoneVerified")
                .withArgs(milestoneId, 75, 3); // UnderReview status

            const milestone = await escrow.getMilestone(milestoneId);
            expect(milestone.status).to.equal(3); // UnderReview
        });

        it("Should auto-reject when AI score < 50", async function () {
            const { escrow, freelancer, aiAgent, client, mneeToken, depositAmount, milestoneId } =
                await loadFixture(fundedMilestoneFixture);

            await escrow.connect(freelancer).submitMilestone(milestoneId);

            await expect(escrow.connect(aiAgent).recordVerification(milestoneId, 30))
                .to.emit(escrow, "MilestoneRefunded");

            const milestone = await escrow.getMilestone(milestoneId);
            expect(milestone.status).to.equal(5); // Rejected

            // Check client got refund
            expect(await mneeToken.balanceOf(client.address)).to.equal(depositAmount);
        });
    });

    describe("Manual Approval/Rejection", function () {
        async function underReviewFixture() {
            const fixture = await loadFixture(deployContractsFixture);
            const { escrow, client, freelancer, arbiter, aiAgent, depositAmount } = fixture;

            await escrow.connect(client).createProject(freelancer.address, arbiter.address);
            const deadline = Math.floor(Date.now() / 1000) + 86400;
            await escrow.connect(client).addMilestone(1, depositAmount, "Build homepage", deadline);
            await escrow.connect(client).fundMilestone(1);
            await escrow.connect(freelancer).submitMilestone(1);
            await escrow.connect(aiAgent).recordVerification(1, 75); // Flag for review

            return { ...fixture, milestoneId: 1 };
        }

        it("Should allow client to manually approve", async function () {
            const { escrow, client, freelancer, mneeToken, depositAmount, milestoneId } =
                await loadFixture(underReviewFixture);

            await expect(escrow.connect(client).approveMilestone(milestoneId))
                .to.emit(escrow, "MilestoneApproved");

            expect(await mneeToken.balanceOf(freelancer.address)).to.equal(depositAmount);
        });

        it("Should allow client to reject", async function () {
            const { escrow, client, mneeToken, depositAmount, milestoneId } =
                await loadFixture(underReviewFixture);

            await expect(escrow.connect(client).rejectMilestone(milestoneId))
                .to.emit(escrow, "MilestoneRefunded");

            // Client gets back original deposit plus refund
            expect(await mneeToken.balanceOf(client.address)).to.equal(depositAmount);
        });
    });

    describe("Dispute Resolution", function () {
        async function underReviewFixture() {
            const fixture = await loadFixture(deployContractsFixture);
            const { escrow, client, freelancer, arbiter, aiAgent, depositAmount } = fixture;

            await escrow.connect(client).createProject(freelancer.address, arbiter.address);
            const deadline = Math.floor(Date.now() / 1000) + 86400;
            await escrow.connect(client).addMilestone(1, depositAmount, "Build homepage", deadline);
            await escrow.connect(client).fundMilestone(1);
            await escrow.connect(freelancer).submitMilestone(1);
            await escrow.connect(aiAgent).recordVerification(1, 75);

            return { ...fixture, milestoneId: 1 };
        }

        it("Should allow freelancer to raise dispute", async function () {
            const { escrow, freelancer, milestoneId } = await loadFixture(underReviewFixture);

            await expect(escrow.connect(freelancer).raiseDispute(milestoneId))
                .to.emit(escrow, "DisputeRaised")
                .withArgs(milestoneId, freelancer.address);

            const milestone = await escrow.getMilestone(milestoneId);
            expect(milestone.status).to.equal(6); // Disputed
        });

        it("Should allow arbiter to resolve in favor of freelancer", async function () {
            const { escrow, freelancer, arbiter, mneeToken, depositAmount, milestoneId } =
                await loadFixture(underReviewFixture);

            await escrow.connect(freelancer).raiseDispute(milestoneId);

            await expect(escrow.connect(arbiter).resolveDispute(milestoneId, true))
                .to.emit(escrow, "DisputeResolved")
                .withArgs(milestoneId, true, arbiter.address);

            expect(await mneeToken.balanceOf(freelancer.address)).to.equal(depositAmount);
        });

        it("Should allow arbiter to resolve in favor of client", async function () {
            const { escrow, freelancer, arbiter, client, mneeToken, depositAmount, milestoneId } =
                await loadFixture(underReviewFixture);

            await escrow.connect(freelancer).raiseDispute(milestoneId);

            await expect(escrow.connect(arbiter).resolveDispute(milestoneId, false))
                .to.emit(escrow, "DisputeResolved")
                .withArgs(milestoneId, false, arbiter.address);

            expect(await mneeToken.balanceOf(client.address)).to.equal(depositAmount);
        });
    });

    describe("Access Control", function () {
        it("Should only allow owner to set AI agent", async function () {
            const { escrow, client, aiAgent } = await loadFixture(deployContractsFixture);

            await expect(
                escrow.connect(client).setAIAgent(aiAgent.address)
            ).to.be.revertedWithCustomError(escrow, "OwnableUnauthorizedAccount");
        });

        it("Should only allow AI agent to record verification", async function () {
            const { escrow, client, freelancer, arbiter, depositAmount } = await loadFixture(deployContractsFixture);

            await escrow.connect(client).createProject(freelancer.address, arbiter.address);
            const deadline = Math.floor(Date.now() / 1000) + 86400;
            await escrow.connect(client).addMilestone(1, depositAmount, "Test", deadline);
            await escrow.connect(client).fundMilestone(1);
            await escrow.connect(freelancer).submitMilestone(1);

            await expect(
                escrow.connect(client).recordVerification(1, 95)
            ).to.be.revertedWith("Not the AI agent");
        });
    });
});

describe("ReputationNFT", function () {
    async function deployNFTFixture() {
        const [owner, recipient] = await ethers.getSigners();

        const ReputationNFT = await ethers.getContractFactory("ReputationNFT");
        const nft = await ReputationNFT.deploy();

        return { nft, owner, recipient };
    }

    it("Should mint reputation NFT", async function () {
        const { nft, owner, recipient } = await loadFixture(deployNFTFixture);

        await expect(nft.mintReputation(recipient.address, "ipfs://test"))
            .to.emit(nft, "ReputationMinted")
            .withArgs(recipient.address, 1, "ipfs://test");

        expect(await nft.balanceOf(recipient.address)).to.equal(1);
        expect(await nft.tokenURI(1)).to.equal("ipfs://test");
    });

    it("Should only allow owner to mint", async function () {
        const { nft, recipient } = await loadFixture(deployNFTFixture);

        await expect(
            nft.connect(recipient).mintReputation(recipient.address, "ipfs://test")
        ).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
    });

    it("Should increment token counter", async function () {
        const { nft, recipient } = await loadFixture(deployNFTFixture);

        await nft.mintReputation(recipient.address, "ipfs://test1");
        await nft.mintReputation(recipient.address, "ipfs://test2");

        expect(await nft.tokenCounter()).to.equal(3);
        expect(await nft.totalMinted()).to.equal(2);
    });
});
