import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Dao } from "../target/types/dao";
import { assert } from "chai";
import { 
  createMint, 
  getOrCreateAssociatedTokenAccount, 
  mintTo 
} from "@solana/spl-token";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";

describe("dao", () => {
  // Configure the client to use the local cluster.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.dao as Program<Dao>;
  const wallet = provider.wallet;
  const payer = wallet.payer;

  let mint1: anchor.web3.PublicKey;
  let tokenAccount: any;
  let daoPda: anchor.web3.PublicKey;
  let proposalPda: anchor.web3.PublicKey;
  let votePda: anchor.web3.PublicKey;
  const name = "Hello";

  async function getdata(pdaAccount: anchor.web3.PublicKey) {
    return await program.account.dao.fetch(pdaAccount);
  }

  before(async () => {
    // Setup mint and token account
    mint1 = await createMint(
      provider.connection, 
      payer,
      wallet.publicKey,
      null,
      9
    );

    tokenAccount = await getOrCreateAssociatedTokenAccount(
      provider.connection,
      payer,
      mint1,
      wallet.publicKey,
    );

    await mintTo(
      provider.connection,
      payer,
      mint1,
      tokenAccount.address,
      payer,
      10 * LAMPORTS_PER_SOL,
    );

    // Derive PDAs
    [daoPda] = anchor.web3.PublicKey.findProgramAddressSync([
      Buffer.from("dao"), 
      wallet.publicKey.toBuffer(), 
      Buffer.from(name)
    ], program.programId);
  });

  it("Initialize DAO!", async () => {
    const tx = await program.methods.initialize(name).accounts({
      creator: wallet.publicKey,
      daoAccount: daoPda,
      systemProgram: anchor.web3.SystemProgram.programId,
    }).rpc();
    console.log("Your transaction signature", tx);
    
    const daoData = await getdata(daoPda);
    assert.equal(daoData.name, name);
  });

  it("Create proposal!", async () => {
    const daoData = await getdata(daoPda);
    
    [proposalPda] = anchor.web3.PublicKey.findProgramAddressSync([
      Buffer.from("proposal"),
      daoPda.toBuffer(),
      daoData.proposalCount.toArrayLike(Buffer, "le", 8)
    ], program.programId);

    const metadata = "Proposal 1";
    const tx = await program.methods.initProposal(metadata).accounts({
      creator: wallet.publicKey,
      daoAccount: daoPda,
      proposal: proposalPda,
      systemProgram: anchor.web3.SystemProgram.programId,
    }).rpc();
    console.log(tx);
  });

  it("Vote", async () => {
    [votePda] = anchor.web3.PublicKey.findProgramAddressSync([
      Buffer.from("vote"), 
      wallet.publicKey.toBuffer(),
      proposalPda.toBuffer()
    ], program.programId);

    const voteType = 1;
    const tx = await program.methods.castVote(voteType).accounts({
      voter: wallet.publicKey,
      daoAccount: daoPda,
      proposal: proposalPda,
      vote: votePda,
      creatorTokenAccount: tokenAccount.address,
      systemProgram: anchor.web3.SystemProgram.programId
    }).rpc();
    console.log(tx);
    
    const proposalData = await program.account.proposal.fetch(proposalPda);
    console.log(proposalData);
  });
});