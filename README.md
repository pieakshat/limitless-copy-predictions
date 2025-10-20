# Limitless CTF Transaction Analyzer

This script fetches leaderboard data from the Limitless Exchange API and analyzes transactions between leaderboard participants and the CTF contract on Base network.

## Features

- Fetches leaderboard data from Limitless Exchange API
- Extracts account addresses from leaderboard participants
- Queries Base network for transactions involving the CTF contract
- Provides detailed transaction analysis and reporting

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

Run the script:
```bash
pnpm start
```

Or directly with Node.js:
```bash
node index.js
```

## What the Script Does

1. **Fetches Leaderboard Data**: Gets the top 10 participants from Season 2 leaderboard
2. **Extracts Addresses**: Pulls out all account addresses from the leaderboard
3. **Queries Base Network**: For each address, fetches transaction history
4. **Filters CTF Transactions**: Only shows transactions involving the CTF contract (`0xC9c98965297Bc527861c898329Ee280632B76e18`)
5. **Reports Results**: Displays detailed transaction information including:
   - Transaction hash
   - From/To addresses
   - Value transferred
   - Gas used
   - Block number
   - Timestamp
   - Success/failure status

## Configuration

- **CTF Address**: `0xC9c98965297Bc527861c898329Ee280632B76e18`
- **API URL**: `https://api.etherscan.io/v2/api` (Etherscan v2 API)
- **Chain ID**: `8453` (Base network)
- **Rate Limiting**: 200ms delay between requests to avoid API limits

## Output Example

```
🚀 Starting Limitless CTF Transaction Analysis...

📊 Fetching leaderboard data...
Leaderboard data fetched successfully!

🔍 Extracting account addresses...
Found 10 account addresses: [0x026A153A48D2425c50C0782c1f449699ae6b8B51, ...]

🔎 Fetching CTF transactions for all addresses...

📋 RESULTS SUMMARY:
==================================================
✅ Found CTF transactions for 3 addresses:

📍 Address: 0x026A153A48D2425c50C0782c1f449699ae6b8B51
   Transactions: 2
   1. Hash: 0x1234...
      From: 0x026A153A48D2425c50C0782c1f449699ae6b8B51
      To: 0xC9c98965297Bc527861c898329Ee280632B76e18
      Value: 0 wei
      Gas Used: 21000
      Block: 12345678
      Timestamp: 2024-01-15T10:30:00.000Z
      Status: Success
```

## Notes

- The script includes rate limiting to respect API limits
- All transactions are filtered to only show those involving the CTF contract
- Error handling is included for network issues and API failures
- The script processes addresses sequentially to avoid overwhelming the API
