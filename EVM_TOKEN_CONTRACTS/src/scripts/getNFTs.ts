import {
  Network,
  Alchemy,
  AlchemySettings,
  OwnedNftsResponse,
} from "alchemy-sdk";

const alchemy: Alchemy = new Alchemy({
  apiKey: process.env.ALCHEMY_API_KEY,
  network: Network.MATIC_MUMBAI,
} as AlchemySettings);

(async () => {
  const ownerNFTs: string = process.env.FROM_ADDRESS_IN_TRANSFER_SCRIPT;
  console.log(`Fetching NFTs for: ${ownerNFTs} ....`);

  const returnedNFTs: OwnedNftsResponse = await alchemy.nft.getNftsForOwner(
    ownerNFTs
  );
  console.log(`${returnedNFTs.totalCount} NFTs found.`);

  for (const nft of returnedNFTs.ownedNfts)
    console.log("Token ID:", nft.tokenId, "&& Address:", nft.contract.address);
})();
