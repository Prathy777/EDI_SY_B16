import { ethers } from 'ethers';
import AgroChainTradeArtifact from '../contracts/AgroChainTrade.json';

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const HARDHAT_CHAIN_ID = "0x7a69"; // 31337 in hex
const MOCK_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // Hardhat Account #0

/**
 * Checks if MetaMask window.ethereum is present.
 */
export const isMetaMaskInstalled = () => {
    return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
};

/**
 * Get the Web3 Browser Provider or fallback to local JSON-RPC provider.
 */
export const getProvider = () => {
    if (isMetaMaskInstalled()) {
        return new ethers.BrowserProvider(window.ethereum);
    }
    return new ethers.JsonRpcProvider("http://127.0.0.1:8545");
};

/**
 * Get the current Web3 Signer or fallback to local Hardhat Signer.
 */
export const getSigner = async () => {
    if (isMetaMaskInstalled()) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        return await provider.getSigner();
    }
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    return new ethers.Wallet(MOCK_PRIVATE_KEY, provider);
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
 * Requests wallet connection or yields Hardhat mock address as a fallback.
 * @returns {Promise<string>} Wallet address
 */
export const connectWallet = async () => {
    if (isMetaMaskInstalled()) {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        const provider = new ethers.BrowserProvider(window.ethereum);
        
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
    }
    
    // Transparent Local Fallback for Demo Mode
    console.warn("MetaMask not detected. Falling back to local Hardhat node account.");
    return "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
};

