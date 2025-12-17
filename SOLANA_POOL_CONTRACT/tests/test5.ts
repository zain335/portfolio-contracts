import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PreSalePool } from "../target/types/pre_sale_pool";
import { ASSOCIATED_TOKEN_PROGRAM_ID, createAccount, createAssociatedTokenAccountInstruction, createMint, getAccount, mintTo, TOKEN_PROGRAM_ID, transferChecked } from "@solana/spl-token";
import { PreSalePoolContextWallet, get_sol } from "./program/walletContext";

describe("test-5", () => {
    // Configure the client to use the local cluster.
    anchor.setProvider(anchor.AnchorProvider.env());

    const program = anchor.workspace.PreSalePool as Program<PreSalePool>;
    const connection = anchor.AnchorProvider.env().connection;
    const provider = anchor.getProvider();
    const ctx = new PreSalePoolContextWallet(program, provider);

    console.log("PROGRAM ID: ", program.programId.toString());

    let buyer = anchor.web3.Keypair.generate();
    let pool_deployer = anchor.web3.Keypair.generate();
    let admin = anchor.web3.Keypair.generate();
    const sig_signer = anchor.web3.Keypair.generate();

    const buy_token_rate = new anchor.BN("1000000000");
    const buy_token_decimals = 6;
    const sell_token_rate = new anchor.BN("1000000000");
    const sell_token_decimals = 6;
    const native_rate = new anchor.BN("1000000000");
    const native_decimals = 9;
    let buy_token_mint: anchor.web3.PublicKey = null;
    let sell_token_mint: anchor.web3.PublicKey = null;
    let buy_token_pmd_acc: anchor.web3.PublicKey = null;
    let sell_token_pmd_acc: anchor.web3.PublicKey = null;
    let buy_token_buyer_acc: anchor.web3.PublicKey = null;
    let sell_token_buyer_acc: anchor.web3.PublicKey = null;
    let sell_token_pool_deployer_acc: anchor.web3.PublicKey = null;

    let pool_idx: number = null;

    it("should-init_vars", async () => {

        pool_idx = (await ctx.rd_pools_count()).count;
        const pmd_pda = ctx.get_pool_metadata_pda(pool_idx);

        await get_sol(connection, buyer.publicKey, 1e11);
        await get_sol(connection, pool_deployer.publicKey, 1e11);
        await get_sol(connection, admin.publicKey, 1e11);
        await get_sol(connection, pmd_pda, 1e9);

        buy_token_mint = await createMint(connection, admin, admin.publicKey, admin.publicKey, buy_token_decimals);
        sell_token_mint = await createMint(connection, admin, admin.publicKey, admin.publicKey, sell_token_decimals);

        buy_token_pmd_acc = await createAccount(connection, admin, buy_token_mint, pmd_pda, anchor.web3.Keypair.generate());
        sell_token_pmd_acc = await createAccount(connection, admin, sell_token_mint, pmd_pda, anchor.web3.Keypair.generate());
        buy_token_buyer_acc = await createAccount(connection, admin, buy_token_mint, buyer.publicKey, anchor.web3.Keypair.generate());
        sell_token_buyer_acc = await createAccount(connection, admin, sell_token_mint, buyer.publicKey, anchor.web3.Keypair.generate());
        sell_token_pool_deployer_acc = await createAccount(connection, admin, sell_token_mint, pool_deployer.publicKey, anchor.web3.Keypair.generate());

        await mintTo(connection, admin, buy_token_mint, buy_token_pmd_acc, admin, 1e15);
        await mintTo(connection, admin, sell_token_mint, sell_token_pmd_acc, admin, 1e15);
        await mintTo(connection, admin, buy_token_mint, buy_token_buyer_acc, admin, 1e15);
        await mintTo(connection, admin, sell_token_mint, sell_token_buyer_acc, admin, 1e15);

    })

    it("should-create-pool", async () => {

        // create pool
        var unix_time = (Date.now() / 1000) | 0;
        var tx = await ctx.fn_register_pool(
            sell_token_mint,
            sell_token_pmd_acc,
            new anchor.BN(10000),
            new anchor.BN(unix_time),
            sig_signer.publicKey,
            pool_deployer.publicKey
        );
        await provider.sendAndConfirm(tx, [pool_deployer], {commitment: "confirmed"});
    })

    it("should-add-currencies", async () => {
        // add currencies
        var tx1 = await ctx.fn_set_offered_token_data(pool_idx, buy_token_mint, buy_token_rate, buy_token_decimals, buy_token_pmd_acc, buy_token_buyer_acc, pool_deployer.publicKey);
        var tx2 = await ctx.fn_set_offered_lamports_data(pool_idx, native_rate, native_decimals, pool_deployer.publicKey, pool_deployer.publicKey);
        tx1.add(...(tx2.instructions))
        await provider.sendAndConfirm(tx1, [pool_deployer], {commitment: "confirmed"});
    })

    it("should-set-pool-to-end-state", async () => {
        const new_close_time = new anchor.BN(Math.floor(Date.now() / 1000) + 1);
        const tx = await ctx.fn_set_close_time(pool_idx, new_close_time, pool_deployer.publicKey);
        await provider.sendAndConfirm(tx, [pool_deployer]);
        while (true) {
            const pmd = await ctx.rd_pool_metadata(pool_idx);
            if (pmd.closeTime.lt(new anchor.BN(Math.floor(Date.now() / 1000)))) {
                break;
            }
            await new Promise((resolve) => setTimeout(resolve, 500));
        }
    })

    it("should-refund-remaining-tokens", async () => {

        const [ pool_deployer_ata ] = anchor.web3.PublicKey.findProgramAddressSync(
            [pool_deployer.publicKey.toBuffer(), TOKEN_PROGRAM_ID.toBuffer(), sell_token_mint.toBuffer()],
            ASSOCIATED_TOKEN_PROGRAM_ID
        );

        const atx = createAssociatedTokenAccountInstruction(pool_deployer.publicKey, pool_deployer_ata, pool_deployer.publicKey, sell_token_mint);
        const _tx = await ctx.fn_refund_remaining_tokens(pool_idx, pool_deployer_ata, pool_deployer.publicKey);
        const tx = new anchor.web3.Transaction().add(atx, ...(_tx.instructions));
        await provider.sendAndConfirm(tx, [pool_deployer]);
    })

});

