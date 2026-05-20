import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("AgroChainTradeModule", (m) => {
    const trade = m.contract("AgroChainTrade");

    return { trade };
});
