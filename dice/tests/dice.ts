import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Dice } from "../target/types/dice";
import { publicKey } from "@coral-xyz/anchor/dist/cjs/utils";
import { assert } from "chai";
import {Ed25519Program, Keypair, LAMPORTS_PER_SOL, sendAndConfirmTransaction, SystemProgram, SYSVAR_INSTRUCTIONS_PUBKEY, Transaction} from "@solana/web3.js";
import { randomBytes } from "crypto";
import { BN } from "bn.js";

describe("dice", () => {
  // Configure the client to use the local cluster.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  let seed = new BN(randomBytes(16));

  const program = anchor.workspace.dice as Program<Dice>;
  const wallet = anchor.workspace.dice.provider.wallet;
  const player = new Keypair();
  const house = new Keypair();
  const [vaultPda, vaultBump] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("vault"),house.publicKey.toBuffer()],program.programId); 

  const [betPda, betBump] = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("bet"),vaultPda.toBuffer(),seed.toBuffer("le",16)], program.programId);

 
  
  it("Is initialized!", async () => {
     const sig = await provider.connection.requestAirdrop(
    house.publicKey,
    1 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig);
    const amount = new anchor.BN(100_000_000);
    const tx = await program.methods.initialize(amount)
    .accounts({
      house: house.publicKey,
      vault: vaultPda,
      systemProgram: anchor.web3.SystemProgram.programId,
    }).signers([house]).rpc();

    const lamports = await provider.connection.getBalance(vaultPda);
    const sol = lamports / anchor.web3.LAMPORTS_PER_SOL;
    assert.equal(sol, 0.1);
    console.log("Your transaction signature", tx);
  });

  it("Place bet", async ()=>{
    const sig = await provider.connection.requestAirdrop(
    player.publicKey,
    1 * anchor.web3.LAMPORTS_PER_SOL
    );
    await provider.connection.confirmTransaction(sig);
    const betAmount = new anchor.BN(10_000_000);
    const tx = await program.methods.placeBet(seed,7,betAmount).accounts({
      player: player.publicKey,
      house:house.publicKey,
      vault:vaultPda,
      bet:betPda,
      system_program: anchor.web3.SystemProgram.programId,
    }).signers([player]).rpc();

    const pdaData = await program.account.bet.fetch(betPda);

    assert.equal(pdaData.player.toBase58(),
    player.publicKey.toBase58())
    assert.equal(pdaData.amount.toString(),betAmount.toString());
    assert.equal(pdaData.seed.toString(),seed.toString())
  })

  it ("should refund", async()=>{

    const beforeBalace = await provider.connection.getBalance(vaultPda);
    console.log(beforeBalace.toString())
    const tx = await program.methods.refundBet().accounts({
      player: player.publicKey,
      house:wallet.publicKey,
      vault:vaultPda,
      bet:betPda,
      system_program: anchor.web3.SystemProgram.programId,
    }).signers([player]).rpc()    
   const afterBalace1 = await provider.connection.getBalance(vaultPda);
    console.log(afterBalace1.toString())
  })

  it ("should resolve the bet", async ()=>{
    let account = await anchor.getProvider().connection.getAccountInfo(betPda,"confirmed");

    let sigIx = Ed25519Program.createInstructionWithPrivateKey({
      privateKey: house.secretKey,
      message:account.data.subarray(8)
    });

    console.log(sigIx)
    const signatureBuffer = sigIx.data.subarray(16 + 32, 16 + 32 + 64);

    const resolve_ix = await program.methods.resolveBet(signatureBuffer).accounts({
      player: player.publicKey,
      house: house.publicKey,
      vault:vaultPda,
      bet:betPda,
      instructionSysvar: SYSVAR_INSTRUCTIONS_PUBKEY,
      systemProgram: SystemProgram.programId
    }).signers([house]).instruction();

    const tx = new Transaction().add(sigIx).add(resolve_ix)

    try {
      await sendAndConfirmTransaction(
        program.provider.connection,
        tx,
        [house]
      );
    } catch (error) {
      console.error(error);
      throw(error)
    }
  })
});
