use anchor_lang::prelude::*;
use solana_program::sysvar::instructions::ID as IX_ID;
use anchor_spl::token::Token;
use anchor_spl::token_interface::{Mint, TokenAccount};
use crate::my_accounts::*;
use crate::utils::*;
use crate::my_errors::IDOPoolError;

#[derive(Accounts)]
pub struct InitializeContext<'info> {
    #[account(
        init,
        seeds = [&get_seed(format!("POOLS::COUNT"))],
        bump,
        payer = user,
        space = 8 + 2
    )]
    pub pools_count: Account<'info, PoolsCount>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(
    _token_mint: Pubkey, // token mint of the token being sold
    _token_account: Pubkey, // token account of the token being sold (should be owned by the pool_metadata pda of the given pool)
    _duration: u64,
    _open_time: u64,
    _signer: Pubkey // signer that is required in the signature verifications
)]
pub struct RegisterPoolContext<'info> {
    #[account(
        mut,
        seeds = [&get_seed(format!("POOLS::COUNT"))],
        bump
    )]
    pub pools_count: Account<'info, PoolsCount>,
    #[account(
        init,
        seeds = [&get_seed(format!("POOL::METADATA::{}", pools_count.count))],
        bump,
        payer = user,
        space = 8 + 2 + 4*32 + 5*8
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,
    #[account(
        address = _token_mint
    )]
    pub sell_token_mint: InterfaceAccount<'info, Mint>,
    #[account(
        address = _token_account,
        token::mint = sell_token_mint,
        token::authority = pool_metadata
    )]
    pub sell_token_account: InterfaceAccount<'info, TokenAccount>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
)]
pub struct SetOfferedLamportsDataContext<'info> {
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,
    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, "11111111111111111111111111111111"))],
        bump,
        payer = user,
        space = 8 + 8 + 1 + 32 + 32 + 8
    )]
    pub offered_currency: Account<'info, OfferedCurrency>,
    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
)]
pub struct UpdateOfferedLamportsDataContext<'info> {
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, "11111111111111111111111111111111"))],
        bump
    )]
    pub offered_currency: Account<'info, OfferedCurrency>,
    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _token_mint: Pubkey,
    _rate: u64,
    _decimals: u8,
    _account: Pubkey, // token account under ownership of the pool_metadata pda
    _funding_account: Pubkey // account to which the currency has to be initially forwarded to
)]
pub struct SetOfferedTokenDataContext<'info> {
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,
    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, _token_mint))],
        bump,
        payer = user,
        space = 8 + 8 + 1 + 32 + 32 + 8
    )]
    pub offered_currency: Account<'info, OfferedCurrency>,
    #[account(
        address = _token_mint
    )]
    pub offered_token_mint: InterfaceAccount<'info, Mint>,
    #[account(
        address = _account,
        token::mint = offered_token_mint,
        token::authority = pool_metadata
    )]
    pub offered_token_account: InterfaceAccount<'info, TokenAccount>,
    #[account(
        address = _funding_account,
        token::mint = offered_token_mint
    )]
    pub funding_token_account: InterfaceAccount<'info, TokenAccount>,
    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _token_mint: Pubkey
)]
pub struct UpdateOfferedTokenDataContext<'info> {
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, _token_mint))],
        bump
    )]
    pub offered_currency: Account<'info, OfferedCurrency>,
    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
)]
pub struct SetPoolMetadataContext<'info> {
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,
    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _token_mint: Pubkey,
    _token_account: Pubkey,
)]
pub struct ChangeSaleTokenContext<'info> {
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,
    #[account(
        address = _token_account,
        token::mint = sell_token_mint,
        token::authority = pool_metadata
    )]
    sell_token_account: InterfaceAccount<'info, TokenAccount>,
    #[account(
        address = _token_mint
    )]
    sell_token_mint: InterfaceAccount<'info, Mint>,
    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _candidate: Pubkey,
    _max_amount: u64,
    _min_amount: u64,
    _signature: [u8; 64],
    _lamport_amount: u64
)]
pub struct BuyTokenBySolContext<'info> {
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Box<Account<'info, PoolMetadata>>,
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, "11111111111111111111111111111111"))],
        bump,
    )]
    pub offered_currency: Box<Account<'info, OfferedCurrency>>,
    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_PURCHASED::{}", _pool_index, _candidate))],
        bump,
        payer = user,
        space = 8 + 8
    )]
    pub user_purchased: Box<Account<'info, UserPurchased>>,
    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_BY_CURRENCY::{}::{}", _pool_index, _candidate, "11111111111111111111111111111111"))],
        bump,
        payer = user,
        space = 8 + 8 + 8 + 8 + 32 + 1
    )]
    pub user_by_currency: Box<Account<'info, UserByCurrency>>,
    #[account(
        address = _candidate,
        mut
    )]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
    /// CHECK: Not dangerous since account is not executed
    #[account(
        mut,
        address = offered_currency.funding_account @ IDOPoolError::InvalidAccount
    )]
    pub funding_wallet: AccountInfo<'info>,
    /// CHECK: Not dangerous since an already verified account exists at the given address
    #[account(
        address = pool_metadata.token_account
    )]
    pub token_account: AccountInfo<'info>,
    /// CHECK: Not dangerous since an already verified mint exists at the given address
    #[account(
        address = pool_metadata.token_mint
    )]
    pub token_mint: AccountInfo<'info>,
    /// CHECK: Not dangerous since the address is hardcoded to a system program
    #[account(address = IX_ID)]
    pub ix_sysvar: AccountInfo<'info>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _candidate: Pubkey,
    _max_amount: u64,
    _min_amount: u64,
    _signature: [u8; 64],
    _token: Pubkey,
    _token_amount: u64,
    _token_from_account: Pubkey
)]
pub struct BuyTokenByTokenContext<'info> {
    #[account(
        mut,
        address=_candidate
    )]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Box<Account<'info, PoolMetadata>>,
    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, _token))],
        bump
    )]
    pub offered_currency: Box<Account<'info, OfferedCurrency>>,
    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_PURCHASED::{}", _pool_index, _candidate))],
        bump,
        payer = user,
        space = 8 + 8
    )]
    pub user_purchased: Box<Account<'info, UserPurchased>>,
    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_BY_CURRENCY::{}::{}", _pool_index, _candidate, _token))],
        bump,
        payer = user,
        space = 8 + 8 + 8 + 8 + 32 + 1
    )]
    pub user_by_currency: Box<Account<'info, UserByCurrency>>,
    /// CHECK: Not dangerous since an already verified account exists at the given address
    #[account(
        address = pool_metadata.token_account
    )]
    pub sell_token_account: AccountInfo<'info>,
    /// CHECK: Not dangerous since the address is hardcoded to a system program
    #[account(address = IX_ID)]
    pub ix_sysvar: AccountInfo<'info>,
    #[account(
        mut,
        address = _token_from_account
    )]
    pub token_from_account: InterfaceAccount<'info, TokenAccount>,
    /// CHECK: Not dangerous since an already verified account exists at the given address
    #[account(
        mut,
        address = offered_currency.funding_account
    )]
    pub token_to_account: AccountInfo<'info>,
    /// CHECK: Not dangerous since an already verified account exists at the given address
    #[account(
        address = _token
    )]
    pub buy_token_mint: AccountInfo<'info>,
    pub token_program: Program<'info, Token>,

}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _wallet: Pubkey
)]
pub struct RefundRemainingTokensContext<'info> {

    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,

    #[account(
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,

    /// CHECK: Not dangerous since an already verified account exists at the given address
    #[account(
        mut,
        address = pool_metadata.token_account
    )]
    pub sell_token_account: AccountInfo<'info>,

    #[account(
        address = pool_metadata.token_mint
    )]
    pub sell_token_mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        address = _wallet,
        token::mint = sell_token_mint
    )]
    pub wallet: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _currency: Pubkey,
    _wallet: Pubkey
)]
pub struct RefundRemainingTokenCurrencyContext<'info> {

    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,

    #[account(
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,

    #[account(
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, _currency))],
        bump
    )]
    pub offered_currency: Account<'info, OfferedCurrency>,

    /// CHECK: Not dangerous since an already verified account exists at the given address
    #[account(
        mut,
        address = offered_currency.account
    )]
    pub offered_currency_account: AccountInfo<'info>,

    #[account(
        address = _currency
    )]
    pub offered_currency_mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        address = _wallet,
        token::mint = offered_currency_mint
    )]
    pub wallet: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _wallet: Pubkey
)]
pub struct RefundRemainingNativeCurrencyContext<'info> {

    #[account(
        address = pool_metadata.owner @ IDOPoolError::OnlyOwner,
        mut
    )]
    pub user: Signer<'info>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,

    /// CHECK: Not dangerous since account is not executed
    #[account(
        mut,
        address = _wallet
    )]
    pub wallet: AccountInfo<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _candidate: Pubkey,
    _token_account: Pubkey,
    _amount: u64,
    _signature: [u8; 64]
)]
pub struct ClaimTokensContext<'info> {

    #[account(
        mut,
        address = _candidate
    )]
    pub user: Signer<'info>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,

    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_CLAIMED::{}", _pool_index, _candidate))],
        bump,
        payer = user,
        space = 8 + 8
    )]
    pub user_claimed: Account<'info, UserClaimed>,

    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_PURCHASED::{}", _pool_index, _candidate))],
        bump,
        payer = user,
        space = 8 + 8
    )]
    pub user_purchased: Account<'info, UserPurchased>,

    /// CHECK: Not dangerous since an already verified account exists at the given address
    #[account(
        mut,
        address = pool_metadata.token_account
    )]
    pub sell_token_account: AccountInfo<'info>,

    #[account(
        address = pool_metadata.token_mint
    )]
    pub sell_token_mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        address = _token_account,
        token::mint = sell_token_mint
    )]
    pub candidate_token_account: InterfaceAccount<'info, TokenAccount>,

    pub system_program: Program<'info, System>,

    pub token_program: Program<'info, Token>,

    /// CHECK: Not dangerous since the address is hardcoded to a system program
    #[account(address = IX_ID)]
    pub ix_sysvar: AccountInfo<'info>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _candidate: Pubkey,
    _currency: Pubkey,
    _deadline: u64,
    _signature: [u8; 64]
)]
pub struct RefundTokensContext<'info> {

    #[account(mut)]
    pub user: Signer<'info>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,

    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_CLAIMED::{}", _pool_index, _candidate))],
        bump,
        payer = user,
        space = 8 + 8
    )]
    pub user_claimed: Account<'info, UserClaimed>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_BY_CURRENCY::{}::{}", _pool_index, _candidate, _currency))],
        bump,
    )]
    pub user_by_currency: Account<'info, UserByCurrency>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_PURCHASED::{}", _pool_index, _candidate))],
        bump,
    )]
    pub user_purchased: Account<'info, UserPurchased>,

    #[account(
        init_if_needed,
        seeds = [&get_seed(format!("POOL::DATA::{}::REFUND_CURRENCY::{}", _pool_index, _currency))],
        bump,
        payer = user,
        space = 8 + 8 + 8
    )]
    pub refund_currency: Account<'info, RefundCurrency>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, _currency))],
        bump
    )]
    pub offered_currency: Box<Account<'info, OfferedCurrency>>,

    pub system_program: Program<'info, System>,

    /// CHECK: Not dangerous since the address is hardcoded to a system program
    #[account(address = IX_ID)]
    pub ix_sysvar: AccountInfo<'info>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _candidate: Pubkey,
    _token_account: Pubkey,
    _currency: Pubkey,
    _signature: [u8; 64]
)]
pub struct ClaimRefundTokensContext<'info> {

    #[account(
        mut,
        address = _candidate
    )]
    pub user: Signer<'info>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_BY_CURRENCY::{}::{}", _pool_index, _candidate, _currency))],
        bump,
    )]
    pub user_by_currency: Account<'info, UserByCurrency>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::REFUND_CURRENCY::{}", _pool_index, _currency))],
        bump,
    )]
    pub refund_currency: Account<'info, RefundCurrency>,

    #[account(
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, _currency))],
        bump
    )]
    pub offered_currency: Account<'info, OfferedCurrency>,

    /// CHECK: Not dangerous since an already verified account exists at the given address
    #[account(
        mut,
        address = offered_currency.account
    )]
    pub offered_currency_account: AccountInfo<'info>,

    #[account(
        address = _currency
    )]
    pub offered_currency_mint: InterfaceAccount<'info, Mint>,

    #[account(
        mut,
        address = _token_account,
        token::mint = offered_currency_mint
    )]
    pub candidate_token_account: InterfaceAccount<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,

    /// CHECK: Not dangerous since the address is hardcoded to a system program
    #[account(address = IX_ID)]
    pub ix_sysvar: AccountInfo<'info>,
}

#[derive(Accounts)]
#[instruction(
    _pool_index: u16,
    _candidate: Pubkey,
    _signature: [u8; 64]
)]
pub struct ClaimRefundNativeContext<'info> {

    #[account(
        mut,
        address = _candidate
    )]
    pub user: Signer<'info>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::METADATA::{}", _pool_index))],
        bump,
    )]
    pub pool_metadata: Account<'info, PoolMetadata>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::USER_BY_CURRENCY::{}::{}", _pool_index, _candidate, "11111111111111111111111111111111"))],
        bump,
    )]
    pub user_by_currency: Account<'info, UserByCurrency>,

    #[account(
        mut,
        seeds = [&get_seed(format!("POOL::DATA::{}::REFUND_CURRENCY::{}", _pool_index, "11111111111111111111111111111111"))],
        bump,
    )]
    pub refund_currency: Account<'info, RefundCurrency>,

    #[account(
        seeds = [&get_seed(format!("POOL::DATA::{}::OFFERED_CURRENCY::{}", _pool_index, "11111111111111111111111111111111"))],
        bump
    )]
    pub offered_currency: Account<'info, OfferedCurrency>,

    /// CHECK: Not dangerous since the address is hardcoded to a system program
    #[account(address = IX_ID)]
    pub ix_sysvar: AccountInfo<'info>,

    pub system_program: Program<'info, System>,
}
