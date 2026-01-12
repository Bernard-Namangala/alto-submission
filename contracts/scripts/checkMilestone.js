const { ethers } = require("ethers");

const RPC_URL = "https://sepolia.drpc.org"; // or your RPC
const ESCROW_ADDRESS = "0x0397A852526147006c72AcB40807cE61cf688A6A";

const ABI = [
    "function milestones(uint256) view returns (uint256 id, uint256 projectId, uint256 amount, string description, uint8 status, uint256 deadline, uint256 aiScore)",
    "function projects(uint256) view returns (address client, address freelancer, address arbiter, bool isActive, uint256[] milestoneIds)"
];

const statusNames = ["Pending", "Funded", "Submitted", "UnderReview", "Approved", "Rejected", "Disputed"];

async function checkMilestone(milestoneId) {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(ESCROW_ADDRESS, ABI, provider);

    console.log(`\n=== Milestone ${milestoneId} ===`);
    const m = await contract.milestones(milestoneId);
    console.log("Project ID:", m.projectId.toString());
    console.log("Amount:", ethers.formatEther(m.amount), "MNEE");
    console.log("Status:", statusNames[Number(m.status)], `(${m.status})`);
    console.log("AI Score:", m.aiScore.toString());
    console.log("Description:", m.description);

    // Also check project
    console.log(`\n=== Project ${m.projectId} ===`);
    const p = await contract.projects(m.projectId);
    console.log("Client:", p.client);
    console.log("Freelancer:", p.freelancer);
    console.log("Active:", p.isActive);
}

// Check milestone 2
checkMilestone(2);
