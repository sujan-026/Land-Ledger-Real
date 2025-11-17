/**
 * REFERENCE DEPLOYMENT SCRIPT - For Demonstration Purposes
 * 
 * This script shows how the smart contract would be deployed to a real blockchain.
 * 
 * NOTE: The current application uses simulated blockchain operations and does not
 * require actual contract deployment. This script is preserved for demonstration
 * and reference purposes only.
 */

import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const landRegistry = await LandRegistry.deploy();

  await landRegistry.waitForDeployment();

  const contractAddress = await landRegistry.getAddress();
  const network = await ethers.provider.getNetwork();

  console.log(`\n=== Deployment Summary ===`);
  console.log(`Network: ${network.name} (Chain ID: ${network.chainId})`);
  console.log(`LandRegistry deployed to: ${contractAddress}`);
  console.log(`\nPlease update your .env.local file with:`);
  console.log(`NEXT_PUBLIC_CONTRACT_ADDRESS=${contractAddress}`);
  console.log(`NEXT_PUBLIC_CHAIN_ID=${network.chainId}`);

  // Save deployment info to a JSON file
  const deploymentInfo = {
    network: network.name,
    chainId: Number(network.chainId),
    contractAddress: contractAddress,
    deployedAt: new Date().toISOString()
  };

  const deploymentPath = path.join(__dirname, "../../deployments.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\nDeployment info saved to: ${deploymentPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
