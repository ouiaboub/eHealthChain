const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("🚀 Deploying with account:", deployer.address);

  const EHealth = await ethers.getContractFactory("EHealth");
  const ehealth = await EHealth.deploy();
  await ehealth.waitForDeployment();

  const address = await ehealth.getAddress();
  console.log("✅ EHealth deployed to:", address);
  console.log("\n📋 Copy this address into ehealth-app/src/EHealthApp.jsx");
  console.log("   CONTRACT_ADDRESS =", `"${address}"`);
  console.log("\n👤 Admin (owner) address:", deployer.address);
  console.log("   Use this address in MetaMask as the Admin account.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
