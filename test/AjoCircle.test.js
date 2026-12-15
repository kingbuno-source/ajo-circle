// AjoCircle tests. Tests use the Hardhat in-process network; no ME
// testnet needed.

const { expect } = require("chai");
const { ethers } = require("hardhat");

const ONE_MEC = ethers.parseEther("1"); // 1 MEC (18 decimals, confirmed on ME testnet Nov 29, 2026)

describe("AjoCircle", function () {
  async function deployFixture() {
    const [creator, alice, bob, carol, stranger] = await ethers.getSigners();
    const AjoCircle = await ethers.getContractFactory("AjoCircle");
    const ajo = await AjoCircle.deploy();
    return { ajo, creator, alice, bob, carol, stranger };
  }

  it("creates a circle with the creator as member 1", async function () {
    const { ajo, creator } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    const c = await ajo.getCircle(0);
    expect(c.name).to.equal("December Traders");
    expect(c.creator).to.equal(creator.address);
    expect(c.currentRound).to.equal(1);
    expect(c.active).to.equal(true);
    expect(await ajo.getMembers(0)).to.deep.equal([creator.address]);
  });

  it("lets a verified member join before round 1 starts", async function () {
    const { ajo, alice } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await ajo.addVerifiedMember(0, alice.address);
    await ajo.connect(alice).joinCircle(0);
    expect(await ajo.isMember(0, alice.address)).to.equal(true);
  });

  it("rejects joining for an unverified address", async function () {
    const { ajo, stranger } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await expect(ajo.connect(stranger).joinCircle(0)).to.be.revertedWith(
      "AjoCircle: not verified"
    );
  });

  it("accepts exactly the fixed contribution, once per member per round", async function () {
    const { ajo, creator } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await ajo.contribute(0, { value: ONE_MEC });
    expect(await ajo.hasPaidThisRound(0, creator.address)).to.equal(true);
    await expect(
      ajo.contribute(0, { value: ONE_MEC })
    ).to.be.revertedWith("AjoCircle: already paid this round");
    await expect(
      ajo.contribute(0, { value: ethers.parseEther("0.5") })
    ).to.be.revertedWith("AjoCircle: already paid this round");
  });

  it("rejects a wrong-amount contribution", async function () {
    const { ajo } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await expect(
      ajo.contribute(0, { value: ethers.parseEther("0.5") })
    ).to.be.revertedWith("AjoCircle: must pay exactly the contribution");
  });

  it("pays the whole pot to the member whose turn it is, then advances the round", async function () {
    const { ajo, creator, alice } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await ajo.addVerifiedMember(0, alice.address);
    await ajo.connect(alice).joinCircle(0);
    await ajo.contribute(0, { value: ONE_MEC });
    await ajo.connect(alice).contribute(0, { value: ONE_MEC });
    const before = await ethers.provider.getBalance(creator.address);
    const tx = await ajo.payoutRound(0);
    const receipt = await tx.wait();
    const gas = receipt.gasUsed * receipt.gasPrice;
    const after = await ethers.provider.getBalance(creator.address);
    // Creator is member 1, so round 1 pays the creator 2 MEC (minus payout gas).
    expect(after - before + gas).to.equal(ethers.parseEther("2"));
    const c = await ajo.getCircle(0);
    expect(c.currentRound).to.equal(2);
    expect(c.pot).to.equal(0);
  });

  it("refuses payout before everyone has paid", async function () {
    const { ajo, alice } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await ajo.addVerifiedMember(0, alice.address);
    await ajo.connect(alice).joinCircle(0);
    await ajo.contribute(0, { value: ONE_MEC });
    await expect(ajo.payoutRound(0)).to.be.revertedWith(
      "AjoCircle: not everyone has paid"
    );
  });

  it("closes the circle after every member has received the pot once", async function () {
    const { ajo, alice } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await ajo.addVerifiedMember(0, alice.address);
    await ajo.connect(alice).joinCircle(0);
    // Round 1 -> creator, round 2 -> alice.
    for (let round = 0; round < 2; round++) {
      await ajo.contribute(0, { value: ONE_MEC });
      await ajo.connect(alice).contribute(0, { value: ONE_MEC });
      await ajo.payoutRound(0);
    }
    const c = await ajo.getCircle(0);
    expect(c.active).to.equal(false);
  });

  it("rejects joining after round 1 has started", async function () {
    const { ajo, alice } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await ajo.addVerifiedMember(0, alice.address);
    await ajo.contribute(0, { value: ONE_MEC });
    await expect(ajo.connect(alice).joinCircle(0)).to.be.revertedWith(
      "AjoCircle: round 1 already started"
    );
  });

  it("nextRecipient follows join order", async function () {
    const { ajo, creator, alice, bob } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await ajo.addVerifiedMember(0, alice.address);
    await ajo.connect(alice).joinCircle(0);
    await ajo.addVerifiedMember(0, bob.address);
    await ajo.connect(bob).joinCircle(0);
    expect(await ajo.nextRecipient(0)).to.equal(creator.address);
    for (const member of [null, alice, bob]) {
      const signer = member ? ajo.connect(member) : ajo;
      await signer.contribute(0, { value: ONE_MEC });
    }
    await ajo.payoutRound(0);
    expect(await ajo.nextRecipient(0)).to.equal(alice.address);
  });

  it("creator cannot add the same member twice", async function () {
    const { ajo, alice } = await deployFixture();
    await ajo.createCircle("December Traders", ONE_MEC, 3600, 4);
    await ajo.addVerifiedMember(0, alice.address);
    await ajo.connect(alice).joinCircle(0);
    await expect(ajo.addVerifiedMember(0, alice.address)).to.be.revertedWith(
      "AjoCircle: already a member"
    );
    await expect(ajo.connect(alice).joinCircle(0)).to.be.revertedWith(
      "AjoCircle: already a member"
    );
  });
});
