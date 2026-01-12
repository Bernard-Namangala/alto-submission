# Alto Smart Contracts

Programmable invoicing system with escrow and automated triggers.

## Token Support

### Production (Mainnet)
- **MNEE Stablecoin**: `0x8ccedbAe4916b79da7F3F612EfB2EB93A2bFD6cF`

### Testing (Sepolia)
- **TestUSDC**: Deploy via Hardhat Ignition (included)
- Anyone can claim test tokens via `faucet()` function

## Deployment

### Sepolia Testnet (with Test Token)
```bash
npx hardhat ignition deploy ./ignition/modules/Alto.ts --network sepolia --parameters '{"useTestToken": true, "platformWallet": "YOUR_WALLET"}'
```

### Mainnet (with MNEE)
```bash
npx hardhat ignition deploy ./ignition/modules/Alto.ts --network mainnet --parameters '{"useTestToken": false, "platformWallet": "YOUR_WALLET"}'
```

## Contracts

- **InvoiceNFT**: ERC721 representing invoices
- **Settlement**: Handles payments in 3 modes (PayNow, Allowance, Escrow)
- **EscrowVault**: Holds escrowed funds for guaranteed payments
- **FeeManager**: Platform fee collection (2.5% default)
- **TestUSDC**: Test token for Sepolia (6 decimals, faucet enabled)

## Test Token Faucet

Get 1000 test USDC on Sepolia:
```solidity
TestUSDC.faucet() // Call from any wallet
```

## Verification

After deployment, verify on Etherscan:
```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```
