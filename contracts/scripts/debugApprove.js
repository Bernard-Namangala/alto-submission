const { ethers } = require("ethers");

const RPC_URL = "https://sepolia.drpc.org";
const ESCROW_ADDRESS = "0x0397A852526147006c72AcB40807cE61cf688A6A";
const CLIENT_ADDRESS = "0xdF002bb2c86DcBceBcB815F818BC3848dc6970EE"; // Your wallet

const ABI = [
    "function approveMilestone(uint256 milestoneId) external",
    "function milestones(uint256) view returns (uint256 id, uint256 projectId, uint256 amount, string description, uint8 status, uint256 deadline, uint256 aiScore)",
    "function projects(uint256) view returns (uint256 id, address client, address freelancer, address arbiter, bool isActive)"
];

async function debugApprove(milestoneId) {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(ESCROW_ADDRESS, ABI, provider);

    console.log(`\n=== Debugging approveMilestone(${milestoneId}) ===\n`);

    // Check milestone
    try {
        const m = await contract.milestones(milestoneId);
        console.log("Milestone:", {
            id: m.id.toString(),
            projectId: m.projectId.toString(),
            status: ["Pending", "Funded", "Submitted", "UnderReview", "Approved", "Rejected", "Disputed"][Number(m.status)],
            aiScore: m.aiScore.toString()
        });
    } catch (e) {
        console.log("Error fetching milestone:", e.message);
    }

    // Simulate the call
    console.log("\nSimulating approveMilestone call...");
    console.log("From:", CLIENT_ADDRESS);
    console.log("To:", ESCROW_ADDRESS);

    try {
        const callData = contract.interface.encodeFunctionData("approveMilestone", [milestoneId]);

        await provider.call({
            from: CLIENT_ADDRESS,
            to: ESCROW_ADDRESS,
            data: callData
        });

        console.log("\n✅ Simulation SUCCESSFUL - transaction should work!");
    } catch (error) {
        console.log("\n❌ Simulation FAILED");
        console.log("Reason:", error.reason || error.message);

        if (error.data) {
            try {
                const decoded = contract.interface.parseError(error.data);
                console.log("Decoded Error:", decoded);
            } catch { }
        }

        // Full error for debugging
        console.log("\nFull error:", JSON.stringify(error, null, 2));
    }
}

// Debug milestone 2
debugApprove(2);
