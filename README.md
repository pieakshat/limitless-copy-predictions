# Limitless CTF Transaction Monitor

A comprehensive monitoring system that tracks CTF contract interactions by Limitless leaderboard participants. Features real-time monitoring with cron jobs, detailed transaction analysis, and persistent logging.

## Features

### 🔍 **Real-time Monitoring**
- **Cron Job Scheduling**: Automatically scans every 5 minutes for new CTF transactions
- **Initial Scan**: On startup, fetches the latest 3 CTF transactions for each leaderboard address
- **Duplicate Prevention**: Tracks known transactions to avoid duplicate logging

### 📊 **Transaction Analysis**
- **Detailed Transaction Info**: Hash, block number, gas usage, timestamps
- **Transaction Type Detection**: ETH transfers, contract interactions, method calls
- **Smart Analysis**: Identifies contract interactions vs simple transfers
- **Status Tracking**: Success/failure status for each transaction

### 📁 **Comprehensive Logging**
- **JSON Transaction Log**: Structured data in `logs/ctf_transactions.json`
- **Monitor Log**: Real-time activity log in `logs/monitor.log`
- **Automatic Cleanup**: Keeps only the latest 1000 transactions to prevent file bloat

### 🚀 **Easy Management**
- **Graceful Shutdown**: Handles SIGINT/SIGTERM signals properly
- **Error Handling**: Robust error handling with detailed logging
- **Rate Limiting**: Built-in delays to respect API limits

## Setup

1. Install dependencies:
```bash
pnpm install
```

2. Get a free API key from [Etherscan](https://etherscan.io/apis):
   - Visit https://etherscan.io/apis
   - Sign up for a free account
   - Generate an API key (works for all supported chains)

3. Set up your Etherscan API key (choose one method):
   
   **Method A: Environment Variable (Recommended)**
   ```bash
   export ETHERSCAN_API_KEY="your_actual_api_key_here"
   ```
   
   **Method B: Direct in Code**
   - Replace `'YourApiKeyToken'` with your actual Etherscan API key in `index.js`

## Usage

### 🚀 **Start Monitoring System**
```bash
pnpm monitor
```

### 📊 **Run One-time Analysis**
```bash
pnpm start
```

### 🔧 **Install Dependencies**
```bash
pnpm install-deps
```

## How It Works

### 🔄 **Monitoring Process**

1. **Startup Sequence**:
   - Fetches current leaderboard data
   - Extracts all participant addresses
   - Scans latest 3 CTF transactions per address
   - Stores initial transaction data

2. **Continuous Monitoring** (Every 5 minutes):
   - Refreshes leaderboard addresses
   - Scans for new CTF transactions
   - Analyzes and logs new transactions
   - Updates known transaction set

3. **Transaction Analysis**:
   - **Type Detection**: ETH transfers, contract calls, method invocations
   - **Gas Analysis**: Gas used, gas price, efficiency metrics
   - **Value Tracking**: ETH amounts transferred
   - **Status Monitoring**: Success/failure rates

### 📁 **Log Files**

- **`logs/ctf_transactions.json`**: Structured transaction data
- **`logs/monitor.log`**: Real-time activity and error logs

## Configuration

- **CTF Address**: `0xC9c98965297Bc527861c898329Ee280632B76e18`
- **API URL**: `https://api.etherscan.io/v2/api` (Etherscan v2 API)
- **Chain ID**: `8453` (Base network)
- **Rate Limiting**: 200ms delay between requests to avoid API limits

## Sample Output

### Console Output
```
🚀 Starting Limitless CTF Transaction Monitor...
[2024-01-15T10:30:00.000Z] [INFO] 🔍 Starting initial scan for latest CTF transactions...
[2024-01-15T10:30:01.000Z] [INFO] Found 10 account addresses
[2024-01-15T10:30:02.000Z] [INFO] Scanning address: 0x026A153A48D2425c50C0782c1f449699ae6b8B51
[2024-01-15T10:30:03.000Z] [INFO] Found 2 CTF transactions for 0x026A153A48D2425c50C0782c1f449699ae6b8B51
[2024-01-15T10:30:04.000Z] [INFO] Saved transaction 0x1234... for address 0x026A153A48D2425c50C0782c1f449699ae6b8B51
[2024-01-15T10:30:05.000Z] [INFO] ✅ Monitoring system started. Scans will run every 5 minutes.
[2024-01-15T10:35:00.000Z] [INFO] ⏰ Running scheduled monitoring scan...
[2024-01-15T10:35:01.000Z] [INFO] 🆕 NEW TRANSACTION: 0x5678... from 0xeC3A01880388793217D6cEc83bE57dd144Bfd210
```

### Transaction Log Structure (`logs/ctf_transactions.json`)
```json
[
  {
    "timestamp": "2024-01-15T10:30:04.000Z",
    "address": "0x026A153A48D2425c50C0782c1f449699ae6b8B51",
    "txHash": "0x1234...",
    "blockNumber": "37095204",
    "from": "0x026A153A48D2425c50C0782c1f449699ae6b8B51",
    "to": "0xC9c98965297Bc527861c898329Ee280632B76e18",
    "value": "0",
    "gasUsed": "65939",
    "gasPrice": "1000000000",
    "status": "Success",
    "analysis": {
      "type": "Contract Interaction",
      "description": "Contract method call: 0x12345678",
      "value": "0",
      "gasUsed": "65939",
      "gasPrice": "1000000000",
      "methodId": "0x12345678",
      "isContractInteraction": true,
      "timestamp": "2024-01-15T10:30:00.000Z"
    }
  }
]
```

## Production Deployment

### 🐳 **Docker Deployment**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
CMD ["npm", "run", "monitor"]
```

### 🔄 **PM2 Process Manager**
```bash
pm2 start monitor.js --name "limitless-monitor"
pm2 startup
pm2 save
```

### 📊 **Monitoring & Alerts**
- Monitor log files for errors
- Set up alerts for new high-value transactions
- Track gas usage patterns
- Monitor API rate limits

## Troubleshooting

- **No transactions found**: Verify API key and CTF contract address
- **Rate limiting**: Increase delays between requests
- **Memory issues**: Reduce transaction log retention (currently 1000)
- **API errors**: Check Etherscan API status and key validity
