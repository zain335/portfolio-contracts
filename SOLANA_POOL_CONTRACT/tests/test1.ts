import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PreSalePool } from "../target/types/pre_sale_pool";
import { assert } from "chai";
import { createAccount, createMint, mintTo } from "@solana/spl-token";
import { PreSalePoolContextWallet, get_sol } from "./program/walletContext";
import { BLANK_ADDRESS } from "./program/constants";
import nacl from "tweetnacl";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("test-1", () => {
    // Configure the client to use the local cluster.
    anchor.setProvider(anchor.AnchorProvider.env());

    const program = anchor.workspace.PreSalePool as Program<PreSalePool>;
    const connection = anchor.AnchorProvider.env().connection;
    const provider = anchor.getProvider();
    const ctx = new PreSalePoolContextWallet(program, provider);

    console.log("PROGRAM ID: ", program.programId.toString());

    const deployer = anchor.web3.Keypair.generate();
    let pool_owner = anchor.web3.Keypair.generate();
    let pool_owner1 = anchor.web3.Keypair.generate();
    const sig_signer = anchor.web3.Keypair.generate();
    const buyer1 = anchor.web3.Keypair.generate();
    const buyer2 = anchor.web3.Keypair.generate();

    const token2_rate = new anchor.BN("1234567898");
    const token2_decimals = 6;
    const lamport_rate = new anchor.BN("1876543212");
    let token1_mint = null;
    let token2_mint = null;
    let token1_pmd_acc = null;
    let token1_buyer1_acc = null;
    let token1_buyer2_acc = null;
    let token2_buyer1_acc = null;
    let token2_buyer2_acc = null;
    let token2_funding_wallet = null;
    let token2_pmd_acc = null;
    let lookup_table = null;

    it("init_vars", async () => {
        await get_sol(connection, deployer.publicKey, 1e9);
        await get_sol(connection, pool_owner.publicKey, 1e9);
        await get_sol(connection, pool_owner1.publicKey, 1e9);
        await get_sol(connection, buyer1.publicKey, 1e9);
        await get_sol(connection, buyer2.publicKey, 1e9);
        await get_sol(connection, deployer.publicKey, 1e9);
        await get_sol(connection, ctx.get_pool_metadata_pda(0), 1e9);

        token1_mint = await createMint(connection, deployer, deployer.publicKey, deployer.publicKey, 9);
        token2_mint = await createMint(connection, deployer, deployer.publicKey, deployer.publicKey, token2_decimals);

        token1_pmd_acc = await createAccount(connection, deployer, token1_mint, ctx.get_pool_metadata_pda(0), anchor.web3.Keypair.generate());
        token1_buyer1_acc = await createAccount(connection, deployer, token1_mint, buyer1.publicKey, anchor.web3.Keypair.generate());
        token1_buyer2_acc = await createAccount(connection, deployer, token1_mint, buyer2.publicKey, anchor.web3.Keypair.generate());
        token2_buyer1_acc = await createAccount(connection, deployer, token2_mint, buyer1.publicKey, anchor.web3.Keypair.generate());
        token2_buyer2_acc = await createAccount(connection, deployer, token2_mint, buyer2.publicKey, anchor.web3.Keypair.generate());
        token2_funding_wallet = await createAccount(connection, deployer, token2_mint, pool_owner.publicKey, anchor.web3.Keypair.generate());
        token2_pmd_acc = await createAccount(connection, deployer, token2_mint, ctx.get_pool_metadata_pda(0), anchor.web3.Keypair.generate());

        await mintTo(connection, deployer, token1_mint, token1_pmd_acc, deployer, 1e15);
        await mintTo(connection, deployer, token2_mint, token2_buyer1_acc, deployer, 1e9);
        await mintTo(connection, deployer, token2_mint, token2_buyer2_acc, deployer, 1e9);
        await mintTo(connection, deployer, token2_mint, token2_pmd_acc, deployer, 1e9);

    })

    it("initialize-program", async () => {

        const tx = await ctx.fn_initialize(deployer.publicKey);
        await provider.sendAndConfirm(tx, [deployer], {commitment: "confirmed"});

    });

    it("create-pool", async () => {

        const unix_time = (Date.now() / 1000) | 0;

        const tx = await ctx.fn_register_pool(
            token1_mint,
            token1_pmd_acc,
            new anchor.BN(1000),
            new anchor.BN(unix_time),
            sig_signer.publicKey,
            pool_owner.publicKey
        );
        await provider.sendAndConfirm(tx, [pool_owner], {commitment: "confirmed"});

    });

    it("transfer-pool-ownership", async() => {
        const tx1 = await ctx.fn_transfer_pool_ownership(0, pool_owner1.publicKey, pool_owner.publicKey);
        await provider.sendAndConfirm(tx1, [pool_owner], {commitment: "confirmed"});

        // adjust for ownership change
        pool_owner = pool_owner1;
    })

    it("add-currencies", async () => {
        const tx1 = await ctx.fn_set_offered_lamports_data(0, lamport_rate, 9, pool_owner.publicKey, pool_owner.publicKey);
        const tx2 = await ctx.fn_set_offered_token_data(0, token2_mint, token2_rate, token2_decimals, token2_pmd_acc, token2_funding_wallet, pool_owner.publicKey);
        tx1.add(...(tx2.instructions));
        await provider.sendAndConfirm(tx1, [pool_owner], {commitment: "confirmed"});
    });

    it("buy-token-by-sol", async () => {

        const init_pool_md = await ctx.rd_pool_metadata(0);

        const min_amount = 1;
        const max_amount = 100000000;
        const lamp_to_spend = 1000000;
        const tokensBought = (lamp_to_spend * (lamport_rate.toNumber() / 1e9)) | 0;

        assert(min_amount <= tokensBought &&
            max_amount >= tokensBought &&
            Number((await connection.getTokenAccountBalance(token1_pmd_acc)).value.amount) - init_pool_md.totalUnclaimed.toNumber()
                                    >= tokensBought,
            "Fix your test");

        const message = `${buyer2.publicKey.toString()}::${max_amount}::${min_amount}::${0}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));

        const signature = nacl.sign.detached(messageBytes, sig_signer.secretKey);
        assert( nacl.sign.detached.verify(
            messageBytes,
            signature,
            sig_signer.publicKey.toBytes()
        ), "This error means something is really wrong... Generated sig does not verify properly with same lib!");

        const init_fund_wallet_bal = await connection.getBalance(pool_owner.publicKey);

        const tx = await ctx.fn_buy_token_by_sol_with_permission(
            0,
            buyer2.publicKey,
            new anchor.BN(max_amount),
            new anchor.BN(min_amount),
            Array.from(signature),
            new anchor.BN(lamp_to_spend),
            buyer2.publicKey
        )
        await provider.sendAndConfirm(tx, [buyer2], {commitment: "confirmed"});

        const final_fund_wallet_bal = await connection.getBalance(pool_owner.publicKey);
        const cur_offered = await ctx.rd_offered_currency(0, BLANK_ADDRESS);
        const pool_md = await ctx.rd_pool_metadata(0);
        const user_purchased = await ctx.rd_user_purchased(0, buyer2.publicKey);
        const user_by_currency = await ctx.rd_user_by_currency(0, buyer2.publicKey, BLANK_ADDRESS);

        assert(final_fund_wallet_bal - init_fund_wallet_bal == lamp_to_spend, "Lamport transfer incorrect!");
        assert(cur_offered.currencyRaisedAmount.toNumber() == lamp_to_spend, "Currency raised incorrect");
        assert(pool_md.tokenSold.toNumber() == tokensBought, `Tokens sold incorrect. expected: ${tokensBought} is: ${pool_md.tokenSold.toNumber()}`);
        assert(user_purchased.amount.toNumber() == tokensBought, "User Purchased incorrect");
        assert(user_by_currency.userPurchasedByCurrency.toNumber() == tokensBought, "User Purchased by currency incorrect");
        assert(pool_md.totalUnclaimed.toNumber() == tokensBought, "Total unclaimed incorrect");
        assert(user_by_currency.investedAmountOf.toNumber() == lamp_to_spend, "Invested Amount of incorrect");
    });

    it("buy-token-by-token-1", async () => {

        const init_pool_md = await ctx.rd_pool_metadata(0);

        const min_amount = 1;
        const max_amount = 10000000000000;
        const token_to_spend = 1000000;
        const tokensBought = new anchor.BN(token_to_spend).mul(token2_rate).div(new anchor.BN(Math.pow(10, token2_decimals))).toNumber();

        assert(min_amount <= tokensBought &&
            max_amount >= tokensBought &&
            Number((await connection.getTokenAccountBalance(token1_pmd_acc)).value.amount) - init_pool_md.totalUnclaimed.toNumber() >= tokensBought,
            "Fix your test");

        const message = `${buyer1.publicKey.toString()}::${max_amount}::${min_amount}::${0}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));

        const signature = nacl.sign.detached(messageBytes, sig_signer.secretKey);
        assert( nacl.sign.detached.verify(
          messageBytes,
          signature,
          sig_signer.publicKey.toBytes()
        ), "This error means something is really wrong... Generated sig does not verify properly with same lib!");

        const init_fund_wallet_bal = Number((await connection.getTokenAccountBalance(token2_funding_wallet)).value.amount);
        let init_user_purchased = null;
        try {
            init_user_purchased = (await ctx.rd_user_purchased(0, buyer1.publicKey)).amount.toNumber();
        } catch (_) {
            init_user_purchased = 0;
        }
        const init_total_unclaimed = init_pool_md.totalUnclaimed.toNumber();

        const tx = await ctx.fn_buy_token_by_token_with_permission(
            0,
            buyer1.publicKey,
            new anchor.BN(max_amount),
            new anchor.BN(min_amount),
            Array.from(signature),
            token2_mint,
            new anchor.BN(token_to_spend),
            token2_buyer1_acc,
            buyer1.publicKey,
        )
        try {
            // console.log(message);
            await provider.sendAndConfirm(tx, [buyer1], {commitment: "confirmed"});
        } catch(err) {
            console.log(err);
            throw err;
        }

        const final_fund_wallet_bal = Number((await connection.getTokenAccountBalance(token2_funding_wallet)).value.amount);
        const cur_offered = await ctx.rd_offered_currency(0, token2_mint);
        const pool_md = await ctx.rd_pool_metadata(0);
        const user_by_currency = await ctx.rd_user_by_currency(0, buyer1.publicKey, token2_mint);
        const final_user_purchased = (await ctx.rd_user_purchased(0, buyer1.publicKey)).amount.toNumber();

        assert(final_fund_wallet_bal - init_fund_wallet_bal == token_to_spend, `Token transfer incorrect! expected: ${token_to_spend} is: ${final_fund_wallet_bal - init_fund_wallet_bal}`);
        assert(cur_offered.currencyRaisedAmount.toNumber() == token_to_spend, "Currency raised incorrect");
        assert(pool_md.tokenSold.toNumber() - init_pool_md.tokenSold.toNumber() == tokensBought, `Tokens sold incorrect. expected: ${tokensBought} is: ${pool_md.tokenSold.toNumber() - init_pool_md.tokenSold.toNumber()}`);
        assert(final_user_purchased - init_user_purchased == tokensBought, "User Purchased incorrect");
        assert(user_by_currency.userPurchasedByCurrency.toNumber() == tokensBought, "User Purchased by currency incorrect");
        assert(pool_md.totalUnclaimed.toNumber() - init_total_unclaimed == tokensBought, "Total unclaimed incorrect");
        assert(user_by_currency.investedAmountOf.toNumber() == token_to_spend, "Invested Amount of incorrect");

    })

    it("buy-token-by-token-2", async () => {

        const init_pool_md = await ctx.rd_pool_metadata(0);

        const min_amount = 1;
        const max_amount = 1000000000000;
        const token_to_spend = 1000010;
        const tokensBought = new anchor.BN(token_to_spend).mul(token2_rate).div(new anchor.BN(Math.pow(10, token2_decimals))).toNumber();

        assert(min_amount <= tokensBought &&
            max_amount >= tokensBought &&
            Number((await connection.getTokenAccountBalance(token1_pmd_acc)).value.amount) - init_pool_md.totalUnclaimed.toNumber() >= tokensBought,
            "Fix your test");

        const message = `${buyer2.publicKey.toString()}::${max_amount}::${min_amount}::${0}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));

        const signature = nacl.sign.detached(messageBytes, sig_signer.secretKey);
        assert( nacl.sign.detached.verify(
          messageBytes,
          signature,
          sig_signer.publicKey.toBytes()
        ), "This error means something is really wrong... Generated sig does not verify properly with same lib!");

        const init_fund_wallet_bal = Number((await connection.getTokenAccountBalance(token2_funding_wallet)).value.amount);
        let init_user_purchased = null;
        let init_cur_offered = null;
        try {
            init_user_purchased = (await ctx.rd_user_purchased(0, buyer2.publicKey)).amount.toNumber();
        } catch (_) {
            init_user_purchased = 0;
        }
        try {
            init_cur_offered = await ctx.rd_offered_currency(0, token2_mint);
        } catch (_) {
            init_cur_offered = 0;
        }
        const init_total_unclaimed = init_pool_md.totalUnclaimed.toNumber();

        const tx = await ctx.fn_buy_token_by_token_with_permission(
            0,
            buyer2.publicKey,
            new anchor.BN(max_amount),
            new anchor.BN(min_amount),
            Array.from(signature),
            token2_mint,
            new anchor.BN(token_to_spend),
            token2_buyer2_acc,
            buyer2.publicKey,
        )
        await provider.sendAndConfirm(tx, [buyer2], {commitment: "confirmed"});

        const final_fund_wallet_bal = Number((await connection.getTokenAccountBalance(token2_funding_wallet)).value.amount);
        const cur_offered = await ctx.rd_offered_currency(0, token2_mint);
        const pool_md = await ctx.rd_pool_metadata(0);
        const user_by_currency = await ctx.rd_user_by_currency(0, buyer2.publicKey, token2_mint);
        const final_user_purchased = (await ctx.rd_user_purchased(0, buyer2.publicKey)).amount.toNumber();

        assert(final_fund_wallet_bal - init_fund_wallet_bal == token_to_spend, `Token transfer incorrect! expected: ${token_to_spend} is: ${final_fund_wallet_bal - init_fund_wallet_bal}`);
        assert(cur_offered.currencyRaisedAmount.toNumber() - init_cur_offered.currencyRaisedAmount.toNumber() == token_to_spend, "Currency raised incorrect");
        assert(pool_md.tokenSold.toNumber() - init_pool_md.tokenSold.toNumber() == tokensBought, `Tokens sold incorrect. expected: ${tokensBought} is: ${pool_md.tokenSold.toNumber() - init_pool_md.tokenSold.toNumber()}`);
        assert(final_user_purchased - init_user_purchased == tokensBought, "User Purchased incorrect");
        assert(user_by_currency.userPurchasedByCurrency.toNumber() == tokensBought, "User Purchased by currency incorrect");
        assert(pool_md.totalUnclaimed.toNumber() - init_total_unclaimed == tokensBought, "Total unclaimed incorrect");
        assert(user_by_currency.investedAmountOf.toNumber() == token_to_spend, "Invested Amount of incorrect");

    })

    it("claim-tokens-1", async () => {

        const unix_time = (Date.now() / 1000) | 0;

        // ensure that pool has ended
        const tx1 = await ctx.fn_set_open_time(0, new anchor.BN(unix_time - 1), pool_owner.publicKey);
        const tx2 = await ctx.fn_set_close_time(0, new anchor.BN(unix_time + 1), pool_owner.publicKey);
        await provider.sendAndConfirm(tx1, [pool_owner], {commitment: "confirmed"});
        await provider.sendAndConfirm(tx2, [pool_owner], {commitment: "confirmed"});
        await sleep(1500);

        const amount = new anchor.BN(1e9);
        const message = `${buyer1.publicKey}::${amount}::${0}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));

        const signature = nacl.sign.detached(messageBytes, sig_signer.secretKey);
        assert( nacl.sign.detached.verify(
          messageBytes,
          signature,
          sig_signer.publicKey.toBytes()
        ), "This error means something is really wrong... Generated sig does not verify properly with same lib!");

        const init_pool_md = await ctx.rd_pool_metadata(0);
        const init_src_token_amount = Number((await connection.getTokenAccountBalance(token1_pmd_acc)).value.amount)
        const init_dest_token_amount = Number((await connection.getTokenAccountBalance(token1_buyer1_acc)).value.amount)

        const tx = await ctx.fn_claim_tokens(
            0,
            buyer1.publicKey,
            token1_buyer1_acc,
            amount,
            Array.from(signature),
            buyer1.publicKey
        )
        await provider.sendAndConfirm(tx, [buyer1], {commitment: "confirmed"});

        const final_pool_md = await ctx.rd_pool_metadata(0);
        const final_src_token_amount = Number((await connection.getTokenAccountBalance(token1_pmd_acc)).value.amount)
        const final_dest_token_amount = Number((await connection.getTokenAccountBalance(token1_buyer1_acc)).value.amount)

        assert(
            init_pool_md.totalUnclaimed.toNumber() - final_pool_md.totalUnclaimed.toNumber() == init_src_token_amount - final_src_token_amount,
            "Total Unclaimed not correct"
        );
        assert(
            init_src_token_amount - final_src_token_amount == final_dest_token_amount - init_dest_token_amount &&
            init_src_token_amount - final_src_token_amount <= amount.toNumber(),
            `Transfer value incorrect
            init_src_token_amount - final_src_token_amount: ${init_src_token_amount - final_src_token_amount}
            final_dest_token_amount - init_dest_token_amount: ${final_dest_token_amount - init_dest_token_amount}
            amount.toNumber(): ${amount.toNumber()}`
        );

    })

    it("refund-tokens-1", async () => {

        const unix_time = (Date.now() / 1000) | 0;

        const currency = BLANK_ADDRESS;
        const deadline = unix_time + 10;
        const message = `${buyer2.publicKey}::${currency}::${deadline}::${0}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));

        const signature = nacl.sign.detached(messageBytes, sig_signer.secretKey);
        assert( nacl.sign.detached.verify(
          messageBytes,
          signature,
          sig_signer.publicKey.toBytes()
        ), "This error means something is really wrong... Generated sig does not verify properly with same lib!");

        const init_pool_md = await ctx.rd_pool_metadata(0);
        const init_user_by_currency = await ctx.rd_user_by_currency(0, buyer2.publicKey, currency);
        let init_refund_currency = null;
        try {
            init_refund_currency = await ctx.rd_refund_currency(0, currency);
        } catch(_) {
            init_refund_currency = {normal: new anchor.BN(0), total: new anchor.BN(0)}
        }
        const init_user_purchased = await ctx.rd_user_purchased(0, buyer2.publicKey);
        const init_cur_offered = await ctx.rd_offered_currency(0, currency);

        const tx = await ctx.fn_refund_tokens(
            0,
            buyer2.publicKey,
            currency,
            new anchor.BN(deadline),
            Array.from(signature),
            buyer2.publicKey
        )
        await provider.sendAndConfirm(tx, [buyer2], {commitment: "confirmed"});

        const final_pool_md = await ctx.rd_pool_metadata(0);
        const final_user_by_currency = await ctx.rd_user_by_currency(0, buyer2.publicKey, currency);
        const final_refund_currency = await ctx.rd_refund_currency(0, currency);
        const final_user_purchased = await ctx.rd_user_purchased(0, buyer2.publicKey);
        const final_cur_offered = await ctx.rd_offered_currency(0, currency);

        const currency_amount = init_user_by_currency.investedAmountOf.toNumber();
        const refund_token_amount = init_user_by_currency.userPurchasedByCurrency.toNumber();
        assert(final_user_by_currency.investedAmountOf.toNumber() == 0, "Incorrect Final investedAmountOf");
        assert(final_user_by_currency.userPurchasedByCurrency.toNumber() == 0, "Incorrect Final userPurchasedByCurrency");
        assert(final_user_by_currency.userRefundTokenCurrency.toString() == currency.toString() &&
            final_user_by_currency.userRefundTokenCurrencyAmount.toNumber() == currency_amount &&
            final_user_by_currency.userRefundTokenIsClaimed == false,
                "Incorrect userRefundToken");
        assert(final_refund_currency.total.sub(init_refund_currency.total).toNumber() == currency_amount,
        "Incorrect totalRefundCurrency");
        assert(final_refund_currency.normal.sub(init_refund_currency.normal).toNumber() == currency_amount,
        "Incorrect refundCurrency");
        assert(init_pool_md.totalUnclaimed.toNumber() - final_pool_md.totalUnclaimed.toNumber() == refund_token_amount,
        "Incorrect change in total claimed");
        assert(init_pool_md.tokenSold.toNumber() - final_pool_md.tokenSold.toNumber() == refund_token_amount,
        "Incorrect change in token sold");
        assert(final_pool_md.totalRefunded.toNumber() - init_pool_md.totalRefunded.toNumber() == refund_token_amount,
        "Incorrect change in total refunded");
        assert(init_user_purchased.amount.toNumber() - final_user_purchased.amount.toNumber() == refund_token_amount,
        "Incorrect change in userPurchased");
        assert(init_cur_offered.currencyRaisedAmount.toNumber() - final_cur_offered.currencyRaisedAmount.toNumber() == currency_amount,
        "Incorrect change in currency raised");

    })

    it("refund-tokens-2", async () => {

        const unix_time = (Date.now() / 1000) | 0;

        const currency = token2_mint;
        const deadline = unix_time + 10;
        const message = `${buyer2.publicKey}::${currency}::${deadline}::${0}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));

        const signature = nacl.sign.detached(messageBytes, sig_signer.secretKey);
        assert( nacl.sign.detached.verify(
          messageBytes,
          signature,
          sig_signer.publicKey.toBytes()
        ), "This error means something is really wrong... Generated sig does not verify properly with same lib!");

        const init_pool_md = await ctx.rd_pool_metadata(0);
        const init_user_by_currency = await ctx.rd_user_by_currency(0, buyer2.publicKey, currency);
        let init_refund_currency = null;
        try {
            init_refund_currency = await ctx.rd_refund_currency(0, currency);
        } catch(_) {
            init_refund_currency = {total: new anchor.BN(0), normal: new anchor.BN(0)}
        }
        const init_user_purchased = await ctx.rd_user_purchased(0, buyer2.publicKey);
        const init_cur_offered = await ctx.rd_offered_currency(0, currency);

        const tx = await ctx.fn_refund_tokens(
            0,
            buyer2.publicKey,
            currency,
            new anchor.BN(deadline),
            Array.from(signature),
            buyer2.publicKey
        )
        await provider.sendAndConfirm(tx, [buyer2], {commitment: "confirmed"});

        const final_pool_md = await ctx.rd_pool_metadata(0);
        const final_user_by_currency = await ctx.rd_user_by_currency(0, buyer2.publicKey, currency);
        const final_refund_currency = await ctx.rd_refund_currency(0, currency);
        const final_user_purchased = await ctx.rd_user_purchased(0, buyer2.publicKey);
        const final_cur_offered = await ctx.rd_offered_currency(0, currency);

        const currency_amount = init_user_by_currency.investedAmountOf.toNumber();
        const refund_token_amount = init_user_by_currency.userPurchasedByCurrency.toNumber();
        assert(final_user_by_currency.investedAmountOf.toNumber() == 0, "Incorrect Final investedAmountOf");
        assert(final_user_by_currency.userPurchasedByCurrency.toNumber() == 0, "Incorrect Final userPurchasedByCurrency");
        assert(final_user_by_currency.userRefundTokenCurrency.toString() == currency.toString() &&
            final_user_by_currency.userRefundTokenCurrencyAmount.toNumber() == currency_amount &&
            final_user_by_currency.userRefundTokenIsClaimed == false,
                "Incorrect userRefundToken");
        assert(final_refund_currency.total.toNumber() - init_refund_currency.total.toNumber() == currency_amount,
        "Incorrect totalRefundCurrency");
        assert(final_refund_currency.normal.toNumber() - init_refund_currency.normal.toNumber() == currency_amount,
        "Incorrect refundCurrency");
        assert(init_pool_md.totalUnclaimed.toNumber() - final_pool_md.totalUnclaimed.toNumber() == refund_token_amount,
        "Incorrect change in total claimed");
        assert(init_pool_md.tokenSold.toNumber() - final_pool_md.tokenSold.toNumber() == refund_token_amount,
        "Incorrect change in token sold");
        assert(final_pool_md.totalRefunded.toNumber() - init_pool_md.totalRefunded.toNumber() == refund_token_amount,
        "Incorrect change in total refunded");
        assert(init_user_purchased.amount.toNumber() - final_user_purchased.amount.toNumber() == refund_token_amount,
        "Incorrect change in userPurchased");
        assert(init_cur_offered.currencyRaisedAmount.toNumber() - final_cur_offered.currencyRaisedAmount.toNumber() == currency_amount,
        "Incorrect change in currency raised");

    })

    it("claim-refund-tokens", async () => {

        const currency = token2_mint;
        const candidate = buyer2;
        const message = `${candidate.publicKey}::${currency}::${0}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));

        const signature = nacl.sign.detached(messageBytes, sig_signer.secretKey);
        assert( nacl.sign.detached.verify(
          messageBytes,
          signature,
          sig_signer.publicKey.toBytes()
        ), "This error means something is really wrong... Generated sig does not verify properly with same lib!");

        const init_refund_currency = await ctx.rd_refund_currency(0, currency);
        const offered_currency = await ctx.rd_offered_currency(0, currency);
        const init_src_token_amount = Number((await connection.getTokenAccountBalance(offered_currency.account)).value.amount);
        const init_dst_token_amount = Number((await connection.getTokenAccountBalance(token2_buyer2_acc)).value.amount);
        const uaser_by_currency = await ctx.rd_user_by_currency(0, candidate.publicKey, currency);
        const tx = await ctx.fn_claim_refund_tokens(
            0,
            candidate.publicKey,
            token2_buyer2_acc,
            currency,
            Array.from(signature),
            candidate.publicKey
        );
        try {
            await provider.sendAndConfirm(tx, [candidate], {commitment: "confirmed"});
        } catch(err) {
            console.log(err);
        }

        const final_refund_currency = await ctx.rd_refund_currency(0, currency);
        const final_src_token_amount = Number((await connection.getTokenAccountBalance(offered_currency.account)).value.amount);
        const final_dst_token_amount = Number((await connection.getTokenAccountBalance(token2_buyer2_acc)).value.amount);
        const user_by_currency = await ctx.rd_user_by_currency(0, candidate.publicKey, currency);

        assert(init_refund_currency.normal.toNumber() - final_refund_currency.normal.toNumber() == init_src_token_amount - final_src_token_amount,
            "Incorrect change in refund currency");
        assert(user_by_currency.userRefundTokenIsClaimed == true, "User refund token not marked as claimed");
        assert(init_src_token_amount - final_src_token_amount == final_dst_token_amount - init_dst_token_amount,
            "Incorrect token transfer");

    })

    it("claim-refund-native", async () => {

        const currency = BLANK_ADDRESS;
        const candidate = buyer2;
        const message = `${candidate.publicKey}::${currency}::${0}`;
        const messageBytes = Uint8Array.from(Buffer.from(message));

        const signature = nacl.sign.detached(messageBytes, sig_signer.secretKey);
        assert( nacl.sign.detached.verify(
          messageBytes,
          signature,
          sig_signer.publicKey.toBytes()
        ), "This error means something is really wrong... Generated sig does not verify properly with same lib!");

        const init_refund_currency = await ctx.rd_refund_currency(0, currency);
        const init_src_lamport_amount = await connection.getBalance(ctx.get_pool_metadata_pda(0));
        const init_dst_lamport_amount = await connection.getBalance(candidate.publicKey);

        const tx = await ctx.fn_claim_refund_native(
            0,
            candidate.publicKey,
            Array.from(signature),
            candidate.publicKey
        );
        await provider.sendAndConfirm(tx, [candidate], {commitment: "confirmed"});

        const final_refund_currency = await ctx.rd_refund_currency(0, currency);
        const final_src_lamport_amount = await connection.getBalance(ctx.get_pool_metadata_pda(0));
        const final_dst_lamport_amount = await connection.getBalance(candidate.publicKey);
        const user_by_currency = await ctx.rd_user_by_currency(0, candidate.publicKey, currency);

        assert(init_refund_currency.normal.toNumber() - final_refund_currency.normal.toNumber() == init_src_lamport_amount - final_src_lamport_amount,
            "Incorrect change in refund currency");
        assert(user_by_currency.userRefundTokenIsClaimed == true, "User refund token not marked as claimed");
        assert(init_src_lamport_amount - final_src_lamport_amount <= final_dst_lamport_amount - init_dst_lamport_amount,
            "Incorrect lamport transfer");

    })

});

