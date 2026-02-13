use anchor_lang::prelude::*;

#[error_code]
pub enum DiceError {
    #[msg("Time has not being reached")]
    TimeOutNotReached,
    #[msg("Program error")]
    Ed2551Program,
    #[msg("wrong account length")]
    Ed2551ProgramAccounts,
    #[msg("Wrong signature")]
    Ed2551Signature,
    #[msg("Wrong header")]
    Ed2551Header,
    #[msg("Public key error")]
    Ed2551Pubkey,
    #[msg("Ed2551PubkeyMismatch")]
    Ed2551PubkeyMismatch,
    #[msg("Overflow")]
    Overflow
}
