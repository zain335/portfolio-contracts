import { expect } from "chai";

let Voting: any;
let ZeusPepe721A: any;
let ownerAddress: string;
let moderatorAddress: string;
const startTokenID = 20001;
const name = "ZeusPepe";
const symbol = "ZPEPE";
const maxSupply = 5000;
let alreadyMintedSoFar: number = 0;

describe("ERC-721A: ZeusPepe", () => {
  before("Deploying Contracts", async () => {
    // Deploy the voting contract
    const [owner, moderator] = await ethers.getSigners();
    ownerAddress = owner.address;
    moderatorAddress = moderator.address;
    const deployedVotingContract = await ethers.deployContract("Voting");
    Voting = deployedVotingContract;

    // Deploy Zeus Pepe 721A contract
    const pepe = await ethers.getContractFactory("ZeusPepe721A");
    const deployedZeusPepeContract = await pepe.deploy(
      name,
      symbol,
      maxSupply,
      Voting.address
    );
    ZeusPepe721A = deployedZeusPepeContract;
  });

  it("should successfully set the right name", async () => {
    const _name: string = await ZeusPepe721A.name();
    expect(_name).to.equal(name);
  });

  it("should successfully set the right symbol", async () => {
    const _symbol: string = await ZeusPepe721A.symbol();
    expect(_symbol).to.equal(symbol);
  });

  it('should successfully set "Voting" address', async () => {
    const addressOfVotingContractInPepe: string =
      await ZeusPepe721A.votingContract();
    expect(addressOfVotingContractInPepe).to.equal(Voting.address);
  });

  it("should successfully set contract owner", async () => {
    const owner: string = await ZeusPepe721A.owner();
    expect(owner).to.equal(ownerAddress);
  });

  it("should successfully set contract beneficiary", async () => {
    const beneficiary: string = await ZeusPepe721A.beneficiary();
    expect(beneficiary).to.equal(ownerAddress);
  });

  it("should successfully set contract moderator", async () => {
    const moderator: string = await ZeusPepe721A.moderator();
    expect(moderator).to.equal(ownerAddress);
  });

  it("should successfully set startTokenID", async () => {
    const startTokenId: number = Number(await ZeusPepe721A.startTokenId());
    expect(startTokenId).to.equal(startTokenID);
  });

  it("should successfully set maxSupply", async () => {
    const maxSupply: number = Number(await ZeusPepe721A.maxSupply());
    expect(maxSupply).to.equal(5000);
  });

  it("should successfully set royaltyFeesInBips", async () => {
    const royaltyFeesInBips: number = Number(
      await ZeusPepe721A.royaltyFeesInBips()
    );
    expect(royaltyFeesInBips).to.equal(250);
  });

  it("should successfully set mintPriceInWei", async () => {
    const mintPriceInWei: number = Number(await ZeusPepe721A.mintPriceInWei());
    expect(mintPriceInWei).to.equal(100);
  });

  it("should successfully set maxFreeMintAllowedPerWallet", async () => {
    const maxFreeMintAllowedPerWallet: number = Number(
      await ZeusPepe721A.maxFreeMintAllowedPerWallet()
    );
    expect(maxFreeMintAllowedPerWallet).to.equal(1);
  });

  it("should successfully set maxSupplyFreeNFTs", async () => {
    const maxSupplyFreeNFTs: number = Number(
      await ZeusPepe721A.maxSupplyFreeNFTs()
    );
    expect(maxSupplyFreeNFTs).to.equal(420);
  });
});

describe("freeMint()", () => {
  it("should revert if FREE_MINT_CURRENTLY_PAUSED", async () => {
    await ZeusPepe721A.toggleFreeMintPause(); // pause

    // @ts-ignore
    await expect(ZeusPepe721A.freeMint()).to.be.revertedWith(
      "FREE_MINT_CURRENTLY_PAUSED"
    );
  });

  it("should revert if FREE_MINT_WHITELIST_NOT_APPLICABLE", async () => {
    await ZeusPepe721A.toggleFreeMintPause(); // now unpause

    // @ts-ignore
    await expect(ZeusPepe721A.freeMint()).to.be.revertedWith(
      "FREE_MINT_WHITELIST_NOT_APPLICABLE"
    );
  });

  it("should revert if NOT_WHITELISTED_FOR_FREE_MINT", async () => {
    await ZeusPepe721A.toggleWhiteListCheck(); // apply whitelist now, but don't whitelist me

    // @ts-ignore
    await expect(ZeusPepe721A.freeMint()).to.be.revertedWith(
      "NOT_WHITELISTED_FOR_FREE_MINT"
    );
  });

  it("should free mint successfully with Transfer event", async () => {
    await ZeusPepe721A.addToWhitelist([ownerAddress]); // Whitelist before free minting
    const transaction = await ZeusPepe721A.freeMint();
    const result = await transaction.wait();
    const emittedEvent = result.events[0];
    expect(emittedEvent.event).to.equal("Transfer");
    expect(emittedEvent.args.from).to.equal(
      "0x0000000000000000000000000000000000000000"
    );
    expect(emittedEvent.args.to).to.equal(ownerAddress);
    expect(Number(emittedEvent.args.tokenId)).to.equal(startTokenID);
    alreadyMintedSoFar++;
  });

  it("should have incremented userCurrentFreeNFTBalance to 1", async () => {
    expect(await ZeusPepe721A.userCurrentFreeNFTBalance(ownerAddress)).to.equal(
      1
    );
  });

  it("should have incremented totalFreeMinted to 1", async () => {
    expect(await ZeusPepe721A.totalFreeMinted()).to.equal(1);
  });

  it("should have incremented totalSupply to 1", async () => {
    expect(await ZeusPepe721A.totalSupply()).to.equal(1);
  });

  it("should revert with MAX_FREE_NFT_WALLET_LIMIT_EXHAUSTED", async () => {
    // @ts-ignore
    await expect(ZeusPepe721A.freeMint()).to.be.revertedWith(
      "MAX_FREE_NFT_WALLET_LIMIT_EXHAUSTED"
    );
  });
});

describe("airDrop()", () => {
  it("should revert with LENGTHS_MISMATCH", async () => {
    const receivers = [ownerAddress, moderatorAddress];
    const supplyPerReceiver = [1];
    await expect(
      ZeusPepe721A.airDrop(receivers, supplyPerReceiver)
      // @ts-ignore
    ).to.be.revertedWith("LENGTHS_MISMATCH");
  });

  it("should revert with MAX_NFT_SUPPLY_EXHAUSTED", async () => {
    const receivers = [ownerAddress, moderatorAddress];
    const supplyPerReceiver = [5000, 1000];
    // @ts-ignore
    await expect(
      ZeusPepe721A.airDrop(receivers, supplyPerReceiver)
      // @ts-ignore
    ).to.be.revertedWith("MAX_NFT_SUPPLY_EXHAUSTED");
  });

  it("should successfully airdrop NFTs to the receivers", async () => {
    const totalToDrop: number = 20;
    const receivers = [ownerAddress, moderatorAddress];
    const supplyPerReceiver = [totalToDrop / 2, totalToDrop / 2];

    const trx = await ZeusPepe721A.airDrop(receivers, supplyPerReceiver);
    const result = await trx.wait();

    expect(await ZeusPepe721A.balanceOf(receivers[0])).to.equal(
      1 + totalToDrop / 2
    ); // One free NFT already free minted for this account
    expect(await ZeusPepe721A.balanceOf(receivers[1])).to.equal(
      totalToDrop / 2
    );
    expect(result.events.length).to.equal(totalToDrop);

    for (let i: number = 0; i < totalToDrop / 2; i++) {
      const emittedEvent = result.events[i];
      expect(emittedEvent.event).to.equal("Transfer");
      expect(emittedEvent.args.from).to.equal(
        "0x0000000000000000000000000000000000000000"
      );
      expect(emittedEvent.args.to).to.equal(ownerAddress);
      alreadyMintedSoFar++;
    }

    for (let i: number = totalToDrop / 2; i < totalToDrop; i++) {
      const emittedEvent = result.events[i];
      expect(emittedEvent.event).to.equal("Transfer");
      expect(emittedEvent.args.from).to.equal(
        "0x0000000000000000000000000000000000000000"
      );
      expect(emittedEvent.args.to).to.equal(moderatorAddress);
      alreadyMintedSoFar++;
    }
  });
});

describe("mint()", () => {
  it("should revert INSUFFICIENT_FUNDS_SENT", async () => {
    // @ts-ignore
    await expect(ZeusPepe721A.mint({ value: 99 })).to.be.revertedWith(
      "INSUFFICIENT_FUNDS_SENT"
    );
  });

  it("should revert with NOT_WHITELISTED_FOR_MINT", async () => {
    await ZeusPepe721A.removeFromWhitelist([ownerAddress]);
    //@ts-ignore
    await expect(ZeusPepe721A.mint({ value: 100 })).to.be.revertedWith(
      "NOT_WHITELISTED_FOR_MINT"
    );
  });

  it("should revert with MINT_CURRENTLY_PAUSED", async () => {
    await ZeusPepe721A.addToWhitelist([ownerAddress]);
    await ZeusPepe721A.toggleMintPause();
    //@ts-ignore
    await expect(ZeusPepe721A.mint()).to.be.revertedWith(
      "MINT_CURRENTLY_PAUSED"
    );
  });

  it("should free mint successfully with Transfer event", async () => {
    await ZeusPepe721A.toggleMintPause(); // unpause
    await ZeusPepe721A.addToWhitelist([ownerAddress]); // Whitelist before free minting
    const transaction = await ZeusPepe721A.mint({ value: 100 });
    const result = await transaction.wait();
    const emittedEvent = result.events[0];
    expect(emittedEvent.event).to.equal("Transfer");
    expect(emittedEvent.args.from).to.equal(
      "0x0000000000000000000000000000000000000000"
    );
    expect(emittedEvent.args.to).to.equal(ownerAddress);
    expect(Number(emittedEvent.args.tokenId)).to.equal(
      startTokenID + alreadyMintedSoFar
    );
    alreadyMintedSoFar++;
  });
});
