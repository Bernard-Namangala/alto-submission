# Alto Backend

Backend API for Alto programmable invoicing platform.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Fill in your values
```

3. Set up database (after deploying contracts):
```bash
npm run prisma:migrate
npm run prisma:generate
```

4. Start development server:
```bash
npm run dev
```

## API Endpoints

### Invoices
- `POST /api/invoices/create` - Create new invoice (mints NFT)
- `GET /api/invoices/list?userId=X&role=payer` - List invoices
- `GET /api/invoices/:id` - Get invoice details

## What's Working

✅ Express + TypeScript setup
✅ Prisma database schema
✅ Blockchain integration (ethers.js)
✅ Invoice creation with NFT minting
✅ Invoice listing and details

## TODO

- [ ] AI natural language parser
- [ ] GitHub OAuth + webhooks
- [ ] Auth system (wallet + email)
- [ ] Payment settlement endpoints
