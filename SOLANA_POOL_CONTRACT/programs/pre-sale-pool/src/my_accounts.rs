use anchor_lang::prelude::*;

#[account]
pub struct PoolsCount {
    pub count: u16
}

#[account]
pub struct PoolMetadata {
    pub index: u16,
    pub owner: Pubkey,
    pub token_mint: Pubkey,
    pub token_account: Pubkey,
    pub signer: Pubkey,
    pub open_time: u64,
    pub close_time: u64,
    pub token_sold: u64,
    pub total_unclaimed: u64,
    pub total_refunded: u64
}

#[account]
pub struct OfferedCurrency {
    pub rate: u64,
    pub decimals: u8,
    pub account: Pubkey,
    pub funding_account: Pubkey,
    pub currency_raised_amount: u64
}

#[account]
pub struct UserPurchased {
    pub amount: u64
}

#[account]
pub struct UserByCurrency {
    pub user_purchased_by_currency: u64,
    pub invested_amount_of: u64,
    pub user_refund_token_currency_amount: u64,
    pub user_refund_token_currency: Pubkey,
    pub user_refund_token_is_claimed: bool
}

#[account]
pub struct UserClaimed {
    pub amount: u64
}

#[account]
pub struct RefundCurrency {
    pub normal: u64,
    pub total: u64
}