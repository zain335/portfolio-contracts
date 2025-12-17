import { OPTIMIZER_RUNS, SHOULD_ENABLE_OPTIMIZATION } from "../constants";

// scripts/getBytecodeSize.js
(async function estimateBytecodeSize(): Promise<void> {
  const contractName: string = "ZeusPepe1155";
  const contractArtifacts: any = await ethers.getContractFactory(contractName);
  const bytecode: any = contractArtifacts.bytecode;
  const bytecodeSize: number = bytecode.length / 2;

  console.log(
    `Contract: ${contractName} \nOptimized: ${SHOULD_ENABLE_OPTIMIZATION} \nRuns: ${OPTIMIZER_RUNS / 1000}K \nBytecodeSize: ${bytecodeSize / 1000}K\n**************************`
  );
  process.exit();
})();
