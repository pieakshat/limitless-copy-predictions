require('dotenv').config();
const axios = require('axios');

const url = 'https://api.limitless.exchange/leaderboard/all-time?metric=points&page=1&limit=10&season=SEASON2';
const ctf_address = '0xC9c98965297Bc527861c898329Ee280632B76e18';
const ETHERSCAN_V2_API_URL = 'https://api.etherscan.io/v2/api';
const BASE_CHAIN_ID = 8453; // Base chain ID
// Supported chains: 42161 (Arbitrum), 8453 (Base), 10 (Optimism), 534352 (Scroll), 81457 (Blast)

// Function to fetch leaderboard data
async function fetchLeaderboardData(url) {
    try {
        const response = await axios.get(url);
        return response.data;
    } catch (error) {
        console.error('Error fetching leaderboard data:', error.message);
        throw error;
    }
}

// Function to extract account addresses from leaderboard data
function extractAccountAddresses(leaderboardData) {
    if (!leaderboardData || !leaderboardData.data) {
        console.log('No leaderboard data found');
        return [];
    }

    const addresses = leaderboardData.data.map(item => item.account);
    console.log(`Found ${addresses.length} account addresses:`, addresses);
    return addresses;
}

// Function to fetch transactions for a specific address with CTF contract
async function fetchTransactionsForAddress(address, ctfAddress) {
    try {
        const params = {
            chainid: BASE_CHAIN_ID,
            module: 'account',
            action: 'txlist',
            address: address,
            startblock: 0,
            endblock: 99999999,
            page: 1,
            offset: 1000,
            sort: 'desc',
            apikey: process.env.ETHERSCAN_API_KEY || 'U5H1KSUR7FCPJ73K6CCN3YTN9X993YBIMN' // Set ETHERSCAN_API_KEY environment variable or replace with your key
        };

        const response = await axios.get(ETHERSCAN_V2_API_URL, { params });

        if (response.data.status === '1' && response.data.result) {
            // Filter transactions that involve the CTF address
            const ctfTransactions = response.data.result.filter(tx =>
                tx.to?.toLowerCase() === ctfAddress.toLowerCase() ||
                tx.from?.toLowerCase() === ctfAddress.toLowerCase()
            );

            return ctfTransactions;
        } else {
            console.log(`No transactions found for address ${address}`);
            return [];
        }
    } catch (error) {
        console.error(`Error fetching transactions for ${address}:`, error.message);
        return [];
    }
}

// Function to fetch all CTF transactions for all leaderboard addresses
async function fetchAllCTFTransactions(addresses, ctfAddress) {
    const allTransactions = [];

    console.log(`\nFetching transactions for ${addresses.length} addresses...`);

    for (let i = 0; i < addresses.length; i++) {
        const address = addresses[i];
        console.log(`Processing address ${i + 1}/${addresses.length}: ${address}`);
        console.log(`  Querying Base network (Chain ID: ${BASE_CHAIN_ID})...`);

        const transactions = await fetchTransactionsForAddress(address, ctfAddress);

        if (transactions.length > 0) {
            console.log(`Found ${transactions.length} CTF transactions for ${address}`);
            allTransactions.push({
                address: address,
                transactions: transactions
            });
        }

        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));
    }

    return allTransactions;
}

// Main function to orchestrate the entire process
async function main() {
    try {
        console.log('🚀 Starting Limitless CTF Transaction Analysis...\n');

        // Check if API key is provided
        const apiKey = process.env.ETHERSCAN_API_KEY || '';
        if (apiKey === 'YourApiKeyToken') {
            console.log('⚠️  WARNING: No Etherscan API key provided!');
            console.log('   Please set ETHERSCAN_API_KEY environment variable or update the script with your API key.');
            console.log('   Get a free API key at: https://etherscan.io/apis\n');
        }

        // Step 1: Fetch leaderboard data
        console.log('📊 Fetching leaderboard data...');
        const leaderboardData = await fetchLeaderboardData(url);
        console.log('Leaderboard data fetched successfully!\n');

        // Step 2: Extract account addresses
        console.log('🔍 Extracting account addresses...');
        const addresses = extractAccountAddresses(leaderboardData);

        if (addresses.length === 0) {
            console.log('No addresses found in leaderboard data');
            return;
        }

        // Step 3: Fetch CTF transactions for all addresses
        console.log('🔎 Fetching CTF transactions for all addresses...');
        const ctfTransactions = await fetchAllCTFTransactions(addresses, ctf_address);

        // Step 4: Display results
        console.log('\n📋 RESULTS SUMMARY:');
        console.log('='.repeat(50));

        if (ctfTransactions.length === 0) {
            console.log('❌ No CTF transactions found for any leaderboard addresses');
        } else {
            console.log(`✅ Found CTF transactions for ${ctfTransactions.length} addresses:`);

            ctfTransactions.forEach(({ address, transactions }) => {
                console.log(`\n📍 Address: ${address}`);
                console.log(`   Transactions: ${transactions.length}`);

                transactions.forEach((tx, index) => {
                    console.log(`   ${index + 1}. Hash: ${tx.hash}`);
                    console.log(`      From: ${tx.from}`);
                    console.log(`      To: ${tx.to}`);
                    console.log(`      Value: ${tx.value} wei`);
                    console.log(`      Gas Used: ${tx.gasUsed}`);
                    console.log(`      Block: ${tx.blockNumber}`);
                    console.log(`      Timestamp: ${new Date(tx.timeStamp * 1000).toISOString()}`);
                    console.log(`      Status: ${tx.isError === '0' ? 'Success' : 'Failed'}`);
                    console.log('');
                });
            });
        }

        console.log('\n🎉 Analysis complete!');

    } catch (error) {
        console.error('❌ Error in main process:', error.message);
    }
}

// Run the main function
main(); 