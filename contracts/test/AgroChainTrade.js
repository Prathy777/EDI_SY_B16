import { expect } from "chai";
import pkg from "hardhat";
const { ethers } = pkg;

describe("AgroChainTrade", function () {
  let agroChainTrade;
  let owner, farmer, buyer, inspector, other;

  const FarmerRole = 1;
  const BuyerRole = 2;
  const InspectorRole = 3;

  beforeEach(async function () {
    [owner, farmer, buyer, inspector, other] = await ethers.getSigners();
    const AgroChainTradeFactory = await ethers.getContractFactory("AgroChainTrade");
    agroChainTrade = await AgroChainTradeFactory.deploy();
  });

  describe("User Registration", function () {
    it("Should allow a user to register with a valid role", async function () {
      await expect(agroChainTrade.connect(farmer).registerUser(FarmerRole, "Farmer John"))
        .to.emit(agroChainTrade, "UserRegistered")
        .withArgs(farmer.address, FarmerRole, "Farmer John");

      const user = await agroChainTrade.users(farmer.address);
      expect(user.isRegistered).to.be.true;
      expect(user.role).to.equal(FarmerRole);
      expect(user.name).to.equal("Farmer John");
    });

    it("Should reject registration if already registered", async function () {
      await agroChainTrade.connect(farmer).registerUser(FarmerRole, "Farmer John");
      await expect(agroChainTrade.connect(farmer).registerUser(FarmerRole, "Another Name"))
        .to.be.revertedWith("Already registered");
    });
  });

  describe("Crop Listing", function () {
    beforeEach(async function () {
      await agroChainTrade.connect(farmer).registerUser(FarmerRole, "Farmer John");
      await agroChainTrade.connect(buyer).registerUser(BuyerRole, "Buyer Bob");
    });

    it("Should allow a registered Farmer to list crops", async function () {
      const cropType = "Wheat";
      const quantity = 1000;
      const pricePerUnit = ethers.parseEther("0.001");
      const ipfsHash = "QmTestHash123";

      await expect(agroChainTrade.connect(farmer).listCrop(cropType, quantity, pricePerUnit, ipfsHash))
        .to.emit(agroChainTrade, "CropListed")
        .withArgs(1, farmer.address, cropType, pricePerUnit);

      const listing = await agroChainTrade.listings(1);
      expect(listing.id).to.equal(1);
      expect(listing.farmer).to.equal(farmer.address);
      expect(listing.cropType).to.equal(cropType);
      expect(listing.quantity).to.equal(quantity);
      expect(listing.pricePerUnit).to.equal(pricePerUnit);
      expect(listing.ipfsHash).to.equal(ipfsHash);
      expect(listing.isActive).to.be.true;
    });

    it("Should reject listing if user is not a Farmer", async function () {
      const pricePerUnit = ethers.parseEther("0.001");
      await expect(agroChainTrade.connect(buyer).listCrop("Wheat", 1000, pricePerUnit, "hash"))
        .to.be.revertedWith("Unauthorized role");
    });
  });

  describe("Order Flow and Escrow Management", function () {
    const cropType = "Wheat";
    const quantity = 1000;
    const pricePerUnit = ethers.parseEther("0.001");
    const ipfsHash = "QmTestHash123";
    const orderQuantity = 200;
    const totalPrice = pricePerUnit * BigInt(orderQuantity);

    beforeEach(async function () {
      await agroChainTrade.connect(farmer).registerUser(FarmerRole, "Farmer John");
      await agroChainTrade.connect(buyer).registerUser(BuyerRole, "Buyer Bob");
      await agroChainTrade.connect(inspector).registerUser(InspectorRole, "Inspector Alice");

      await agroChainTrade.connect(farmer).listCrop(cropType, quantity, pricePerUnit, ipfsHash);
    });

    it("Should allow a Buyer to create an order", async function () {
      await expect(agroChainTrade.connect(buyer).createOrder(1, orderQuantity))
        .to.emit(agroChainTrade, "OrderCreated")
        .withArgs(1, 1, buyer.address, totalPrice);

      const order = await agroChainTrade.orders(1);
      expect(order.id).to.equal(1);
      expect(order.listingId).to.equal(1);
      expect(order.buyer).to.equal(buyer.address);
      expect(order.quantity).to.equal(orderQuantity);
      expect(order.totalPrice).to.equal(totalPrice);
      expect(order.status).to.equal(0); // OrderStatus.Pending

      const listing = await agroChainTrade.listings(1);
      expect(listing.quantity).to.equal(quantity - orderQuantity);
    });

    it("Should allow funding of Escrow", async function () {
      await agroChainTrade.connect(buyer).createOrder(1, orderQuantity);

      await expect(agroChainTrade.connect(buyer).fundEscrow(1, { value: totalPrice }))
        .to.emit(agroChainTrade, "EscrowFunded")
        .withArgs(1, buyer.address, totalPrice);

      const order = await agroChainTrade.orders(1);
      expect(order.status).to.equal(1); // OrderStatus.EscrowFunded
    });

    it("Should reject escrow funding with incorrect amount", async function () {
      await agroChainTrade.connect(buyer).createOrder(1, orderQuantity);
      await expect(agroChainTrade.connect(buyer).fundEscrow(1, { value: totalPrice - 1n }))
        .to.be.revertedWith("Incorrect payment amount");
    });

    it("Should allow an Inspector to upload quality hash", async function () {
      await agroChainTrade.connect(buyer).createOrder(1, orderQuantity);
      await agroChainTrade.connect(buyer).fundEscrow(1, { value: totalPrice });

      const reportHash = "QmReportHash556";
      await expect(agroChainTrade.connect(inspector).uploadInspectionHash(1, reportHash))
        .to.emit(agroChainTrade, "InspectionStored")
        .withArgs(1, reportHash);

      const order = await agroChainTrade.orders(1);
      expect(order.inspectionHash).to.equal(reportHash);
    });

    it("Should allow a Farmer to mark order as delivered", async function () {
      await agroChainTrade.connect(buyer).createOrder(1, orderQuantity);
      await agroChainTrade.connect(buyer).fundEscrow(1, { value: totalPrice });

      await agroChainTrade.connect(farmer).markDelivered(1);

      const order = await agroChainTrade.orders(1);
      expect(order.status).to.equal(2); // OrderStatus.Delivered
    });

    it("Should allow Buyer to release escrow and pay Farmer", async function () {
      await agroChainTrade.connect(buyer).createOrder(1, orderQuantity);
      await agroChainTrade.connect(buyer).fundEscrow(1, { value: totalPrice });
      await agroChainTrade.connect(farmer).markDelivered(1);

      const initialFarmerBal = await ethers.provider.getBalance(farmer.address);

      await expect(agroChainTrade.connect(buyer).releaseEscrow(1))
        .to.emit(agroChainTrade, "PaymentReleased")
        .withArgs(1, farmer.address, totalPrice);

      const finalFarmerBal = await ethers.provider.getBalance(farmer.address);
      expect(finalFarmerBal - initialFarmerBal).to.equal(totalPrice);

      const order = await agroChainTrade.orders(1);
      expect(order.status).to.equal(3); // OrderStatus.Completed
    });
  });
});
