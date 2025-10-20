require('dotenv').config();
const axios = require('axios');
const cron = require('node-cron');
const fs = require('fs-extra');
const path = require('path');

const url = 'https://api.limitless.exchange/leaderboard/all-time?metric=points&page=1&limit=10&season=SEASON2';
const ctf_address = '0xC9c98965297Bc527861c898329Ee280632B76e18';
const ETHERSCAN_V2_API_URL = 'https://api.etherscan.io/v2/api';
const BASE_CHAIN_ID = 8453; // Base chain ID

// Create logs directory
const LOGS_DIR = path.join(__dirname, 'logs');
const TRANSACTIONS_LOG = path.join(LOGS_DIR, 'ctf_transactions.json');
const DETAILED_TRANSACTIONS_LOG = path.join(LOGS_DIR, 'detailed_transactions.json');
const MONITOR_LOG = path.join(LOGS_DIR, 'monitor.log');

// Ensure logs directory exists
fs.ensureDirSync(LOGS_DIR);

// Logger function
function log(message, type = 'INFO') {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [${type}] ${message}\n`;

    console.log(logMessage.trim());
    fs.appendFileSync(MONITOR_LOG, logMessage);
}

// Function to fetch leaderboard data
async function fetchLeaderboardData(url) {
    try {
        const response = await axios.get(url);
        return response.data;
    } catch (error) {
        log(`Error fetching leaderboard data: ${error.message}`, 'ERROR');
        throw error;
    }
}

// Function to extract account addresses from leaderboard data
function extractAccountAddresses(leaderboardData) {
    if (!leaderboardData || !leaderboardData.data) {
        log('No leaderboard data found', 'WARN');
        return [];
    }

    const addresses = leaderboardData.data.map(item => item.account);
    log(`Found ${addresses.length} account addresses`, 'INFO');
    return addresses;
}

// Function to fetch latest transactions for an address
async function fetchLatestTransactions(address, limit = 3) {
    try {
        const params = {
            chainid: BASE_CHAIN_ID,
            module: 'account',
            action: 'txlist',
            address: address,
            startblock: 0,
            endblock: 99999999,
            page: 1,
            offset: limit,
            sort: 'desc',
            apikey: process.env.ETHERSCAN_API_KEY || 'U5H1KSUR7FCPJ73K6CCN3YTN9X993YBIMN'
        };

        const response = await axios.get(ETHERSCAN_V2_API_URL, { params });

        if (response.data.status === '1' && response.data.result) {
            return response.data.result;
        } else {
            log(`No transactions found for address ${address}`, 'WARN');
            return [];
        }
    } catch (error) {
        log(`Error fetching transactions for ${address}: ${error.message}`, 'ERROR');
        return [];
    }
}

// Function to get detailed transaction information
async function getTransactionDetails(txHash) {
    try {
        const params = {
            chainid: BASE_CHAIN_ID,
            module: 'proxy',
            action: 'eth_getTransactionByHash',
            txhash: txHash,
            apikey: process.env.ETHERSCAN_API_KEY || 'U5H1KSUR7FCPJ73K6CCN3YTN9X993YBIMN'
        };

        const response = await axios.get(ETHERSCAN_V2_API_URL, { params });

        if (response.data.result) {
            return response.data.result;
        } else {
            log(`No transaction details found for hash ${txHash}`, 'WARN');
            return null;
        }
    } catch (error) {
        log(`Error fetching transaction details for ${txHash}: ${error.message}`, 'ERROR');
        return null;
    }
}

// Function to get transaction receipt for detailed information
async function getTransactionReceipt(txHash) {
    try {
        const params = {
            chainid: BASE_CHAIN_ID,
            module: 'proxy',
            action: 'eth_getTransactionReceipt',
            txhash: txHash,
            apikey: process.env.ETHERSCAN_API_KEY || 'U5H1KSUR7FCPJ73K6CCN3YTN9X993YBIMN'
        };

        const response = await axios.get(ETHERSCAN_V2_API_URL, { params });

        if (response.data.result) {
            return response.data.result;
        } else {
            log(`No transaction receipt found for hash ${txHash}`, 'WARN');
            return null;
        }
    } catch (error) {
        log(`Error fetching transaction receipt for ${txHash}: ${error.message}`, 'ERROR');
        return null;
    }
}

// Function to decode function call from input data
function decodeFunctionCall(inputData) {
    if (!inputData || inputData === '0x') {
        return {
            functionName: 'Transfer',
            functionSignature: '0x',
            parameters: []
        };
    }

    // Common function signatures
    const functionSignatures = {
        '0xa9059cbb': 'transfer(address,uint256)',
        '0x23b872dd': 'transferFrom(address,address,uint256)',
        '0x095ea7b3': 'approve(address,uint256)',
        '0x70a08231': 'balanceOf(address)',
        '0x18160ddd': 'totalSupply()',
        '0x06fdde03': 'name()',
        '0x95d89b41': 'symbol()',
        '0x313ce567': 'decimals()',
        '0xa0712d68': 'mint(uint256)',
        '0x42966c68': 'burn(uint256)',
        '0x40c10f19': 'mint(address,uint256)',
        '0x79cc6790': 'burnFrom(address,uint256)',
        '0x8da5cb5b': 'owner()',
        '0xf2fde38b': 'transferOwnership(address)',
        '0x715018a6': 'renounceOwnership()',
        '0x8456cb59': 'pause()',
        '0x3f4ba83a': 'unpause()',
        '0x5c975abb': 'paused()',
        '0x8c5be1e5': 'approval(address,address,uint256)',
        '0xddf252ad': 'transfer(address,address,uint256)'
    };

    const methodId = inputData.substring(0, 10);
    const functionSignature = functionSignatures[methodId] || 'unknown()';
    const functionName = functionSignature.split('(')[0];

    return {
        functionName: functionName,
        functionSignature: functionSignature,
        methodId: methodId,
        parameters: inputData.substring(10) // Raw parameter data
    };
}

// Function to get comprehensive transaction details
async function getComprehensiveTransactionDetails(txHash, basicTx) {
    try {
        const [txDetails, txReceipt] = await Promise.all([
            getTransactionDetails(txHash),
            getTransactionReceipt(txHash)
        ]);

        const functionCall = decodeFunctionCall(txDetails?.input || basicTx.input);

        const comprehensiveDetails = {
            // Basic transaction info
            hash: txHash,
            blockNumber: txDetails?.blockNumber || basicTx.blockNumber,
            blockHash: txDetails?.blockHash || basicTx.blockHash,
            transactionIndex: txDetails?.transactionIndex || basicTx.transactionIndex,
            from: txDetails?.from || basicTx.from,
            to: txDetails?.to || basicTx.to,
            value: txDetails?.value || basicTx.value,
            gas: txDetails?.gas || basicTx.gas,
            gasPrice: txDetails?.gasPrice || basicTx.gasPrice,
            input: txDetails?.input || basicTx.input,
            nonce: txDetails?.nonce || basicTx.nonce,
            v: txDetails?.v,
            r: txDetails?.r,
            s: txDetails?.s,

            // Receipt information
            gasUsed: txReceipt?.gasUsed || basicTx.gasUsed,
            cumulativeGasUsed: txReceipt?.cumulativeGasUsed,
            contractAddress: txReceipt?.contractAddress,
            logs: txReceipt?.logs || [],
            status: txReceipt?.status || (basicTx.isError === '0' ? '0x1' : '0x0'),

            // Enhanced analysis
            functionCall: functionCall,
            timestamp: new Date(parseInt(basicTx.timeStamp) * 1000).toISOString(),

            // Transfer details
            isETHTransfer: (txDetails?.value || basicTx.value) !== '0x0' && (txDetails?.value || basicTx.value) !== '0',
            isContractInteraction: txDetails?.input && txDetails.input !== '0x',
            isTokenTransfer: functionCall.functionName === 'transfer' || functionCall.functionName === 'transferFrom',

            // CTF specific
            isCTFInteraction: (txDetails?.to || basicTx.to)?.toLowerCase() === ctf_address.toLowerCase(),

            // Logs analysis
            transferLogs: [],
            approvalLogs: [],
            mintLogs: [],
            burnLogs: []
        };

        // Analyze logs for token events
        if (txReceipt?.logs) {
            txReceipt.logs.forEach(log => {
                const topics = log.topics || [];
                if (topics.length > 0) {
                    const eventSignature = topics[0];

                    // Transfer events
                    if (eventSignature === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef') {
                        comprehensiveDetails.transferLogs.push({
                            from: '0x' + topics[1].substring(26),
                            to: '0x' + topics[2].substring(26),
                            value: log.data,
                            tokenAddress: log.address
                        });
                    }

                    // Approval events
                    if (eventSignature === '0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925') {
                        comprehensiveDetails.approvalLogs.push({
                            owner: '0x' + topics[1].substring(26),
                            spender: '0x' + topics[2].substring(26),
                            value: log.data,
                            tokenAddress: log.address
                        });
                    }

                    // Mint events (common signature)
                    if (eventSignature === '0x4c209b5fc8ad50758f13e2e1088ba56a560dff690a1c6fef26394f4c03821c4f') {
                        comprehensiveDetails.mintLogs.push({
                            to: '0x' + topics[1].substring(26),
                            value: log.data,
                            tokenAddress: log.address
                        });
                    }
                }
            });
        }

        return comprehensiveDetails;
    } catch (error) {
        log(`Error getting comprehensive transaction details for ${txHash}: ${error.message}`, 'ERROR');
        return null;
    }
}

// Function to analyze transaction
function analyzeTransaction(tx) {
    const analysis = {
        type: 'Unknown',
        description: 'Transaction analysis pending',
        value: tx.value || '0',
        gasUsed: tx.gasUsed || '0',
        gasPrice: tx.gasPrice || '0',
        methodId: tx.input ? tx.input.substring(0, 10) : '0x',
        isContractInteraction: tx.to?.toLowerCase() === ctf_address.toLowerCase(),
        timestamp: new Date(parseInt(tx.timeStamp) * 1000).toISOString()
    };

    // Basic transaction type analysis
    if (tx.value && tx.value !== '0') {
        analysis.type = 'ETH Transfer';
        analysis.description = `Transfer of ${(parseInt(tx.value) / 1e18).toFixed(4)} ETH`;
    } else if (tx.input && tx.input !== '0x') {
        analysis.type = 'Contract Interaction';
        analysis.description = `Contract method call: ${analysis.methodId}`;
    } else {
        analysis.type = 'Simple Transfer';
        analysis.description = 'Simple ETH transfer';
    }

    return analysis;
}

// Function to save transaction to log file
async function saveTransactionToLog(address, tx, analysis) {
    const transactionLog = {
        timestamp: new Date().toISOString(),
        address: address,
        txHash: tx.hash,
        blockNumber: tx.blockNumber,
        from: tx.from,
        to: tx.to,
        value: tx.value,
        gasUsed: tx.gasUsed,
        gasPrice: tx.gasPrice,
        status: tx.isError === '0' ? 'Success' : 'Failed',
        analysis: analysis
    };

    try {
        // Load existing transactions
        let existingTransactions = [];
        if (await fs.pathExists(TRANSACTIONS_LOG)) {
            const data = await fs.readFile(TRANSACTIONS_LOG, 'utf8');
            existingTransactions = JSON.parse(data);
        }

        // Add new transaction
        existingTransactions.push(transactionLog);

        // Keep only last 1000 transactions to prevent file from growing too large
        if (existingTransactions.length > 1000) {
            existingTransactions = existingTransactions.slice(-1000);
        }

        // Save back to file
        await fs.writeFile(TRANSACTIONS_LOG, JSON.stringify(existingTransactions, null, 2));

        log(`Saved transaction ${tx.hash} for address ${address}`, 'INFO');
    } catch (error) {
        log(`Error saving transaction to log: ${error.message}`, 'ERROR');
    }
}

// Function to save detailed transaction to log file
async function saveDetailedTransactionToLog(address, comprehensiveDetails) {
    const detailedTransactionLog = {
        timestamp: new Date().toISOString(),
        address: address,
        ...comprehensiveDetails
    };

    try {
        // Load existing detailed transactions
        let existingDetailedTransactions = [];
        if (await fs.pathExists(DETAILED_TRANSACTIONS_LOG)) {
            const data = await fs.readFile(DETAILED_TRANSACTIONS_LOG, 'utf8');
            existingDetailedTransactions = JSON.parse(data);
        }

        // Add new detailed transaction
        existingDetailedTransactions.push(detailedTransactionLog);

        // Keep only last 500 detailed transactions to prevent file from growing too large
        if (existingDetailedTransactions.length > 500) {
            existingDetailedTransactions = existingDetailedTransactions.slice(-500);
        }

        // Save back to file
        await fs.writeFile(DETAILED_TRANSACTIONS_LOG, JSON.stringify(existingDetailedTransactions, null, 2));

        log(`Saved detailed transaction ${comprehensiveDetails.hash} for address ${address}`, 'INFO');
    } catch (error) {
        log(`Error saving detailed transaction to log: ${error.message}`, 'ERROR');
    }
}

// Main function to run the analysis
async function runAnalysis() {
    log('🚀 Starting Limitless CTF Transaction Analysis...', 'INFO');

    try {
        // Check if API key is provided
        const apiKey = process.env.ETHERSCAN_API_KEY || 'U5H1KSUR7FCPJ73K6CCN3YTN9X993YBIMN';
        if (!apiKey) {
            log('⚠️  WARNING: No Etherscan API key provided!', 'WARN');
            log('   Please set ETHERSCAN_API_KEY environment variable', 'WARN');
            log('   Get a free API key at: https://etherscan.io/apis', 'WARN');
        }

        // Step 1: Fetch leaderboard data
        log('📊 Fetching leaderboard data...', 'INFO');
        const leaderboardData = await fetchLeaderboardData(url);
        log('Leaderboard data fetched successfully!', 'INFO');

        // Step 2: Extract account addresses
        log('🔍 Extracting account addresses...', 'INFO');
        const addresses = extractAccountAddresses(leaderboardData);

        if (addresses.length === 0) {
            log('No addresses found in leaderboard data', 'ERROR');
            return;
        }

        // Step 3: Fetch latest 3 transactions for each address
        log('🔎 Fetching latest 3 transactions for each address...', 'INFO');
        let totalTransactionsFound = 0;
        let ctfTransactionsFound = 0;

        for (let i = 0; i < addresses.length; i++) {
            const address = addresses[i];
            log(`Processing address ${i + 1}/${addresses.length}: ${address}`, 'INFO');
            log(`  Querying Base network (Chain ID: ${BASE_CHAIN_ID})...`, 'INFO');

            const transactions = await fetchLatestTransactions(address, 3);

            if (transactions.length > 0) {
                log(`Found ${transactions.length} transactions for ${address}`, 'INFO');
                totalTransactionsFound += transactions.length;

                // Check each transaction for CTF contract interaction
                for (const tx of transactions) {
                    const analysis = analyzeTransaction(tx);

                    // Log all transactions, but highlight CTF interactions
                    if (analysis.isContractInteraction) {
                        log(`🎯 CTF INTERACTION: ${tx.hash}`, 'INFO');
                        ctfTransactionsFound++;
                    } else {
                        log(`📝 Transaction: ${tx.hash} (${analysis.type})`, 'INFO');
                    }

                    // Save basic transaction log
                    await saveTransactionToLog(address, tx, analysis);

                    // Fetch and save detailed transaction information
                    log(`🔍 Fetching detailed information for transaction ${tx.hash}...`, 'INFO');
                    const comprehensiveDetails = await getComprehensiveTransactionDetails(tx.hash, tx);

                    if (comprehensiveDetails) {
                        await saveDetailedTransactionToLog(address, comprehensiveDetails);

                        // Log detailed information
                        const functionCall = comprehensiveDetails.functionCall;
                        log(`   Function: ${functionCall.functionName}`, 'INFO');
                        log(`   Method ID: ${functionCall.methodId}`, 'INFO');

                        if (comprehensiveDetails.isETHTransfer) {
                            const ethValue = (parseInt(comprehensiveDetails.value, 16) / 1e18).toFixed(6);
                            log(`   ETH Transfer: ${ethValue} ETH`, 'INFO');
                        }

                        if (comprehensiveDetails.transferLogs.length > 0) {
                            log(`   Token Transfers: ${comprehensiveDetails.transferLogs.length}`, 'INFO');
                        }

                        if (comprehensiveDetails.approvalLogs.length > 0) {
                            log(`   Approvals: ${comprehensiveDetails.approvalLogs.length}`, 'INFO');
                        }

                        if (comprehensiveDetails.isCTFInteraction) {
                            log(`   🎯 CTF Contract Interaction detected!`, 'INFO');
                        }
                    } else {
                        log(`   ⚠️  Could not fetch detailed information for ${tx.hash}`, 'WARN');
                    }

                    // Add delay between detailed fetches to avoid rate limiting
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            } else {
                log(`No transactions found for ${address}`, 'WARN');
            }

            // Add delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 200));
        }

        // Step 4: Display results
        log('📋 RESULTS SUMMARY:', 'INFO');
        log('='.repeat(50), 'INFO');
        log(`Total transactions found: ${totalTransactionsFound}`, 'INFO');
        log(`CTF contract interactions: ${ctfTransactionsFound}`, 'INFO');
        log(`Addresses processed: ${addresses.length}`, 'INFO');

        if (ctfTransactionsFound === 0) {
            log('❌ No CTF contract interactions found', 'WARN');
        } else {
            log(`✅ Found ${ctfTransactionsFound} CTF contract interactions!`, 'INFO');
        }

        log('🎉 Analysis complete!', 'INFO');

    } catch (error) {
        log(`❌ Error in analysis: ${error.message}`, 'ERROR');
    }
}

// Function to start the monitoring system
async function startMonitoring() {
    log('🚀 Starting Limitless CTF Transaction Monitor...', 'INFO');
    log('📁 Transaction logs saved to: ' + TRANSACTIONS_LOG, 'INFO');
    log('📁 Detailed transaction logs saved to: ' + DETAILED_TRANSACTIONS_LOG, 'INFO');
    log('📁 Monitor logs saved to: ' + MONITOR_LOG, 'INFO');

    // Run initial analysis
    await runAnalysis();

    // Schedule analysis every 5 minutes
    cron.schedule('*/5 * * * *', async () => {
        log('⏰ Running scheduled analysis...', 'INFO');
        await runAnalysis();
    });

    log('✅ Monitoring system started. Analysis will run every 5 minutes.', 'INFO');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    log('🛑 Shutting down monitoring system...', 'INFO');
    process.exit(0);
});

process.on('SIGTERM', () => {
    log('🛑 Shutting down monitoring system...', 'INFO');
    process.exit(0);
});

// Start the monitoring system
startMonitoring().catch(error => {
    log(`Failed to start monitoring system: ${error.message}`, 'ERROR');
    process.exit(1);
});