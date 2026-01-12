import { http, createConfig } from 'wagmi';
import { sepolia, mainnet } from 'wagmi/chains';
import { getDefaultConfig } from 'connectkit';

export const config = createConfig(
    getDefaultConfig({
        // Your dApps chains
        chains: [sepolia, mainnet],
        transports: {
            // RPC URL for each chain
            [sepolia.id]: http(),
            [mainnet.id]: http(),
        },

        // Required API Keys
        walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'c0df0eaf491950bdd0586e92150372df',

        // Required App Info
        appName: "Alto",
        appDescription: "Programmable Invoicing",
        appUrl: "https://alto.finance",
        appIcon: "https://alto.finance/logo.png",
    }),
);
