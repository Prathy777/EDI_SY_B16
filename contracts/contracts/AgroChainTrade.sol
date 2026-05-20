// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract AgroChainTrade {
    enum OrderStatus { Pending, EscrowFunded, Delivered, Completed, Cancelled }
    enum UserRole { None, Farmer, Buyer, Inspector }

    struct User {
        address wallet;
        UserRole role;
        string name;
        bool isRegistered;
    }

    struct CropListing {
        uint256 id;
        address farmer;
        string cropType;
        uint256 quantity; // in kg
        uint256 pricePerUnit; // in wei
        string ipfsHash; // Metadata/images
        bool isActive;
    }

    struct Order {
        uint256 id;
        uint256 listingId;
        address buyer;
        uint256 quantity;
        uint256 totalPrice;
        OrderStatus status;
        string inspectionHash; // IPFS hash for inspection report
    }

    mapping(address => User) public users;
    mapping(uint256 => CropListing) public listings;
    mapping(uint256 => Order) public orders;

    uint256 public nextListingId = 1;
    uint256 public nextOrderId = 1;

    event UserRegistered(address indexed wallet, UserRole role, string name);
    event CropListed(uint256 indexed listingId, address indexed farmer, string cropType, uint256 pricePerUnit);
    event OrderCreated(uint256 indexed orderId, uint256 indexed listingId, address indexed buyer, uint256 totalPrice);
    event EscrowFunded(uint256 indexed orderId, address indexed buyer, uint256 amount);
    event PaymentReleased(uint256 indexed orderId, address indexed farmer, uint256 amount);
    event InspectionStored(uint256 indexed orderId, string ipfsHash);

    modifier onlyRegistered() {
        require(users[msg.sender].isRegistered, "User not registered");
        _;
    }

    modifier onlyRole(UserRole _role) {
        require(users[msg.sender].role == _role, "Unauthorized role");
        _;
    }

    function registerUser(UserRole _role, string memory _name) external {
        require(!users[msg.sender].isRegistered, "Already registered");
        require(_role == UserRole.Farmer || _role == UserRole.Buyer || _role == UserRole.Inspector, "Invalid role");

        users[msg.sender] = User({
            wallet: msg.sender,
            role: _role,
            name: _name,
            isRegistered: true
        });

        emit UserRegistered(msg.sender, _role, _name);
    }

    function listCrop(string memory _cropType, uint256 _quantity, uint256 _pricePerUnit, string memory _ipfsHash) external onlyRole(UserRole.Farmer) {
        listings[nextListingId] = CropListing({
            id: nextListingId,
            farmer: msg.sender,
            cropType: _cropType,
            quantity: _quantity,
            pricePerUnit: _pricePerUnit,
            ipfsHash: _ipfsHash,
            isActive: true
        });

        emit CropListed(nextListingId, msg.sender, _cropType, _pricePerUnit);
        nextListingId++;
    }

    function createOrder(uint256 _listingId, uint256 _quantity) external onlyRole(UserRole.Buyer) {
        CropListing storage listing = listings[_listingId];
        require(listing.isActive, "Listing not active");
        require(listing.quantity >= _quantity, "Not enough quantity");

        uint256 totalPrice = _quantity * listing.pricePerUnit;

        orders[nextOrderId] = Order({
            id: nextOrderId,
            listingId: _listingId,
            buyer: msg.sender,
            quantity: _quantity,
            totalPrice: totalPrice,
            status: OrderStatus.Pending,
            inspectionHash: ""
        });

        // Reserve the quantity
        listing.quantity -= _quantity;
        if (listing.quantity == 0) {
            listing.isActive = false;
        }

        emit OrderCreated(nextOrderId, _listingId, msg.sender, totalPrice);
        nextOrderId++;
    }

    function fundEscrow(uint256 _orderId) external payable onlyRole(UserRole.Buyer) {
        Order storage order = orders[_orderId];
        require(order.buyer == msg.sender, "Not your order");
        require(order.status == OrderStatus.Pending, "Invalid status");
        require(msg.value == order.totalPrice, "Incorrect payment amount");

        order.status = OrderStatus.EscrowFunded;
        emit EscrowFunded(_orderId, msg.sender, msg.value);
    }

    function uploadInspectionHash(uint256 _orderId, string memory _ipfsHash) external onlyRole(UserRole.Inspector) {
        Order storage order = orders[_orderId];
        require(order.status == OrderStatus.EscrowFunded || order.status == OrderStatus.Delivered, "Invalid order status");
        
        order.inspectionHash = _ipfsHash;
        emit InspectionStored(_orderId, _ipfsHash);
    }

    function markDelivered(uint256 _orderId) external onlyRole(UserRole.Farmer) {
        Order storage order = orders[_orderId];
        CropListing memory listing = listings[order.listingId];
        require(listing.farmer == msg.sender, "Not the seller");
        require(order.status == OrderStatus.EscrowFunded, "Invalid status");

        order.status = OrderStatus.Delivered;
    }

    function releaseEscrow(uint256 _orderId) external onlyRole(UserRole.Buyer) {
        Order storage order = orders[_orderId];
        require(order.buyer == msg.sender, "Not your order");
        require(order.status == OrderStatus.Delivered, "Order not delivered yet");

        order.status = OrderStatus.Completed;
        CropListing memory listing = listings[order.listingId];
        
        // Transfer funds to farmer
        (bool success, ) = payable(listing.farmer).call{value: order.totalPrice}("");
        require(success, "Transfer failed");

        emit PaymentReleased(_orderId, listing.farmer, order.totalPrice);
    }

    function getListing(uint256 _listingId) external view returns (CropListing memory) {
        return listings[_listingId];
    }

    function getOrder(uint256 _orderId) external view returns (Order memory) {
        return orders[_orderId];
    }
}
