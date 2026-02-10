import { parseAbi } from "viem";

export const OCBI_ADDRESS = process.env
  .NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`;

export const OCBI_ABI = parseAbi([
  // READS
  "function getBookCore(uint256) view returns (uint256,address,uint256,string,string,uint8,string,string,uint256,uint256,uint256,string,uint256,bool)",
  "function getPublisher(uint256) view returns ((uint256,address,string,string,string,string,string,string,bool,uint256))",

  // WRITES
  "function registerPublisher((address,string,string,string,string,string,string)) returns (uint256)",
  "function registerBook((address,uint256,string,string,string[],uint8[],string[],uint8,string,string,uint256,uint256,uint256,string,string[5],string[5])) returns (uint256)",
]);
