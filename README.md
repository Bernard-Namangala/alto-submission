# Alto

> Automated invoicing and payments on the blockchain

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-blue)](https://soliditylang.org/)

Alto is a decentralized invoicing platform that enables secure payments through smart contracts. Create invoices, accept crypto payments, set up subscriptions, and automate payments based on real work completion.

## 🌐 Live Demo

- **App**: [alto-frontend-iota.vercel.app](https://alto-frontend-iota.vercel.app)
- **Token Faucet**: [alto-frontend-iota.vercel.app/faucet](https://alto-frontend-iota.vercel.app/faucet)

## ✨ Features

- **Invoice NFTs** — Each invoice is minted as an NFT, providing permanent proof of work
- **Escrow Payments** — Funds are locked in a smart contract vault until work is delivered
- **Recurring Subscriptions** — Set up auto-charging subscriptions with client approval
- **GitHub Integration** — Automatically release payment when a PR is merged
- **Jira Integration** — Trigger payments when issues are marked as resolved
- **Multi-token Support** — Pay with MNEE tokens (testnet)

## 🏗️ Architecture

```
alto/
├── frontend/          # Next.js 15 web application
├── backend/           # Express.js API server
├── contracts/         # Solidity smart contracts (Hardhat)
└── docs/              # Technical documentation
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database
- MetaMask or compatible wallet

### 1. Clone & Install

```bash
git clone https://github.com/your-username/alto.git
cd alto

# Install all dependencies
cd frontend && npm install && cd ..
cd backend && npm install && cd ..
cd contracts && npm install && cd ..
```

### 2. Environment Setup

**Backend** (`backend/.env`):
```env
DATABASE_URL="postgresql://user:password@localhost:5432/alto"
JWT_SECRET="your-secret-key"
PRIVATE_KEY="your-wallet-private-key"
INVOICE_NFT_ADDRESS="0x..."
SETTLEMENT_ADDRESS="0x..."
ESCROW_VAULT_ADDRESS="0x..."
```

**Frontend** (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

**Contracts** (`contracts/.env`):
```env
SEPOLIA_RPC_URL="https://sepolia.infura.io/v3/..."
PRIVATE_KEY="your-deployer-private-key"
ETHERSCAN_API_KEY="your-etherscan-key"
```

### 3. Database Setup

```bash
cd backend
npx prisma generate
npx prisma db push
```

### 4. Run Development Servers

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

Visit `http://localhost:3000` to access the app.

## 📜 Smart Contracts

Deployed on Sepolia Testnet:

| Contract | Address |
|----------|---------|
| InvoiceNFT | `0x...` |
| Settlement | `0x...` |
| EscrowVault | `0x...` |
| TestToken (MNEE) | `0x...` |

### Contract Features

- **InvoiceNFT**: ERC-721 tokens representing invoices
- **Settlement**: Handles direct payments and allowance-based auto-pay
- **EscrowVault**: Locks funds until conditions are met

## 🔗 Integrations

### GitHub

Connect your GitHub account to enable PR-based payment triggers:
1. Go to Settings → Integrations
2. Click "Connect GitHub"
3. Enable webhooks on repositories you want to track

### Jira

Connect Jira for issue-based triggers:
1. Go to Settings → Integrations
2. Enter your Jira domain, email, and API token
3. Link invoices to specific issues

## 🛠️ Tech Stack

**Frontend**:
- Next.js 15 (App Router)
- React 19
- Wagmi + Viem (Web3)
- ConnectKit (Wallet connection)

**Backend**:
- Express.js
- Prisma ORM
- PostgreSQL
- JWT Authentication

**Smart Contracts**:
- Solidity 0.8.24
- Hardhat
- OpenZeppelin

## 📚 Documentation

Detailed documentation is available in the `/docs` folder:

- [Overview](docs/01-overview.md)
- [Smart Contracts](docs/02-smart-contracts.md)
- [Backend API](docs/03-backend.md)
- [Frontend](docs/04-frontend.md)
- [Features](docs/06-features.md)

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

Built with ❤️ for the hackathon
