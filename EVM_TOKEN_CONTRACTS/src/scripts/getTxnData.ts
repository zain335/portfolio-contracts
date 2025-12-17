import { ethers } from "ethers";

function getData(): string {
  const functionSignature = "burn(uint256)";

  // Calculate the function selector
  const functionSelector = ethers.utils.id(functionSignature);
  // const functionSelector = ethers.utils.id(functionSignature).substring(0, 10);

  // Encode the function parameters (empty in this case)
  const encodedData = ethers.utils.defaultAbiCoder.encode(["uint256"], [1000]);

  // Combine function selector and encoded data
  const data = ethers.utils.hexConcat([functionSelector, encodedData]);

  return data;
}

// Example usage
const encodedData = getData();
console.log(encodedData);

const getDescriptionHash = (description: string) => {
  return ethers.utils.id(description);
};

console.log(getDescriptionHash("burn"));

function generateByteCode(abi: string, args: [string[], any[]]): string {
  const functionSignature = abi;

  // Calculate the function selector
  const functionSelector = ethers.utils.id(functionSignature);
  // const functionSelector = ethers.utils.id(functionSignature).substring(0, 10);

  // Encode the function parameters (empty in this case)
  const encodedData = ethers.utils.defaultAbiCoder.encode(args[0], args[1]);

  // Combine function selector and encoded data
  const data = ethers.utils.hexConcat([functionSelector, encodedData]);

  return data;
}

console.log(generateByteCode("withdraw(uint256)", [["uint256"], [1000]]));
