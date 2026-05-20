import { ethers } from 'ethers';
import AgroChainTradeArtifact from '../contracts/AgroChainTrade.json';

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const HARDHAT_CHAIN_ID = "0x7a69"; // 31337 in hex

/**
 * Get the Web3 Browser Provider.
 */
export const getProvider = () => {
    if (!window.ethereum) throw new Error("MetaMask is not installed");
    return new ethers.BrowserProvider(window.ethereum);
};

/**
 * Get the current Web3 Signer.
 */
export const getSigner = async () => {
    const provider = getProvider();
    return await provider.getSigner();
};

/**
 * Get the contract instance, optionally attached to a signer.
 * @param {boolean} withSigner 
 */
export const getContract = async (withSigner = false) => {
    const abi = AgroChainTradeArtifact.abi;
    if (withSigner) {
        const signer = await getSigner();
        return new ethers.Contract(CONTRACT_ADDRESS, abi, signer);
    }
    const provider = getProvider();
    return new ethers.Contract(CONTRACT_ADDRESS, abi, provider);
};

/**
 * Requests wallet connection and ensures connection to Hardhat local chain.
 * @returns {Promise<string>} Wallet address
 */
export const connectWallet = async () => {
    if (!window.ethereum) throw new Error("MetaMask is not installed");
    
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
    const provider = getProvider();
    
    const network = await provider.getNetwork();
    if (network.chainId !== 31337n) {
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: HARDHAT_CHAIN_ID }],
            });
        } catch (switchError) {
            if (switchError.code === 4902) {
                try {
                    await window.ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [{
                            chainId: HARDHAT_CHAIN_ID,
                            chainName: 'Hardhat Localhost',
                            nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                            rpcUrls: ['http://127.0.0.1:8545'],
                        }],
                    });
                } catch (addError) {
                    throw new Error("Please add and switch to Hardhat Localhost (RPC: http://127.0.0.1:8545, ChainID: 31337) in your MetaMask.");
                }
            } else {
                throw switchError;
            }
        }
    }
    return accounts[0];
};
