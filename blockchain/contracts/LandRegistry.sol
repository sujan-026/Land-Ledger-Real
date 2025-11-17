// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * REFERENCE SMART CONTRACT - For Demonstration Purposes
 * 
 * This Solidity smart contract demonstrates how property tokenization would work
 * on a real blockchain (Ethereum/Polygon). 
 * 
 * NOTE: The current application uses a simulated blockchain implementation
 * (see lib/blockchain-simulator.ts) that mimics blockchain operations using
 * a Next.js backend and Supabase database. This provides a realistic demo
 * without requiring actual blockchain deployment or gas fees.
 * 
 * This contract file is preserved to show:
 * - Smart contract architecture
 * - Property tokenization logic  
 * - KYC verification on-chain
 * - Security patterns (ReentrancyGuard, access control)
 */

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/// @title PropertyToken
/// @notice ERC-20 token representing shares in a property
contract PropertyToken is ERC20, Ownable {
    uint256 public immutable tokenPrice;
    uint256 public immutable totalSupplyLimit;
    address public immutable propertyRegistry;

    constructor(
        string memory name,
        string memory symbol,
        uint256 _tokenPrice,
        uint256 _totalSupplyLimit,
        address _propertyRegistry
    ) ERC20(name, symbol) Ownable(msg.sender) {
        tokenPrice = _tokenPrice;
        totalSupplyLimit = _totalSupplyLimit;
        propertyRegistry = _propertyRegistry;
    }

    /// @notice Mint tokens (only callable by registry)
    function mint(address to, uint256 amount) external {
        require(msg.sender == propertyRegistry, "Only registry can mint");
        require(totalSupply() + amount <= totalSupplyLimit, "Exceeds supply limit");
        _mint(to, amount);
    }

    /// @notice Burn tokens (only callable by registry)
    function burn(address from, uint256 amount) external {
        require(msg.sender == propertyRegistry, "Only registry can burn");
        _burn(from, amount);
    }
}

/// @title LandRegistry
/// @notice Main registry contract for property tokenization with KYC verification
contract LandRegistry is ReentrancyGuard {
    struct Property {
        uint256 propertyId;
        address tokenContract;
        uint256 totalTokens;
        uint256 availableTokens;
        uint256 tokenPrice;
        address seller;
        bool isActive;
    }

    mapping(uint256 => Property) public properties;
    mapping(address => mapping(uint256 => uint256)) public tokenBalances; // user => propertyId => balance
    mapping(uint256 => address) public propertyTokens; // propertyId => tokenContract address
    mapping(address => bool) public kycVerified; // KYC verification status for users

    uint256 public propertyCounter;
    address public admin;

    event PropertyCreated(
        uint256 indexed propertyId,
        address indexed tokenContract,
        address indexed seller,
        uint256 totalTokens,
        uint256 tokenPrice
    );

    event TokensPurchased(
        uint256 indexed propertyId,
        address indexed buyer,
        uint256 tokens,
        uint256 totalPrice,
        bytes32 indexed txHash
    );

    event TokensSold(
        uint256 indexed propertyId,
        address indexed seller,
        uint256 tokens,
        uint256 totalPrice,
        bytes32 indexed txHash
    );

    event PropertyDeactivated(uint256 indexed propertyId);
    event KYCStatusUpdated(address indexed user, bool isVerified);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier propertyExists(uint256 propertyId) {
        require(properties[propertyId].isActive, "Property does not exist");
        _;
    }

    modifier onlyKYCVerified() {
        require(kycVerified[msg.sender], "KYC verification required");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    /// @notice Create a new property with tokenization
    /// @param propertyId Unique identifier for the property
    /// @param name Token name
    /// @param symbol Token symbol
    /// @param totalTokens Total number of tokens for this property
    /// @param tokenPrice Price per token in wei
    function createProperty(
        uint256 propertyId,
        string memory name,
        string memory symbol,
        uint256 totalTokens,
        uint256 tokenPrice
    ) external returns (address) {
        require(propertyId > 0, "Invalid property ID");
        require(properties[propertyId].propertyId == 0, "Property already exists");
        require(totalTokens > 0, "Total tokens must be greater than 0");
        require(tokenPrice > 0, "Token price must be greater than 0");

        // Deploy new PropertyToken contract
        PropertyToken tokenContract = new PropertyToken(
            name,
            symbol,
            tokenPrice,
            totalTokens,
            address(this)
        );

        address tokenAddress = address(tokenContract);

        properties[propertyId] = Property({
            propertyId: propertyId,
            tokenContract: tokenAddress,
            totalTokens: totalTokens,
            availableTokens: totalTokens,
            tokenPrice: tokenPrice,
            seller: msg.sender,
            isActive: true
        });

        propertyTokens[propertyId] = tokenAddress;
        propertyCounter++;

        emit PropertyCreated(propertyId, tokenAddress, msg.sender, totalTokens, tokenPrice);

        return tokenAddress;
    }

    /// @notice Purchase tokens for a property (requires KYC verification)
    /// @param propertyId The property ID
    /// @param tokens Number of tokens to purchase
    function purchaseTokens(uint256 propertyId, uint256 tokens)
        external
        payable
        nonReentrant
        propertyExists(propertyId)
        onlyKYCVerified
    {
        Property storage property = properties[propertyId];
        require(tokens > 0, "Must purchase at least 1 token");
        require(property.availableTokens >= tokens, "Insufficient tokens available");
        require(msg.value >= property.tokenPrice * tokens, "Insufficient payment");

        // Calculate total price
        uint256 totalPrice = property.tokenPrice * tokens;

        // Transfer excess payment back to buyer
        if (msg.value > totalPrice) {
            payable(msg.sender).transfer(msg.value - totalPrice);
        }

        // Update available tokens
        property.availableTokens -= tokens;

        // Mint tokens to buyer
        PropertyToken tokenContract = PropertyToken(property.tokenContract);
        tokenContract.mint(msg.sender, tokens);

        // Update balance tracking
        tokenBalances[msg.sender][propertyId] += tokens;

        // Transfer payment to seller
        payable(property.seller).transfer(totalPrice);

        emit TokensPurchased(
            propertyId,
            msg.sender,
            tokens,
            totalPrice,
            blockhash(block.number - 1)
        );
    }

    /// @notice Sell tokens back (for secondary market, requires KYC verification)
    /// @param propertyId The property ID
    /// @param tokens Number of tokens to sell
    function sellTokens(uint256 propertyId, uint256 tokens)
        external
        nonReentrant
        propertyExists(propertyId)
        onlyKYCVerified
    {
        require(tokens > 0, "Must sell at least 1 token");
        require(tokenBalances[msg.sender][propertyId] >= tokens, "Insufficient balance");

        Property storage property = properties[propertyId];
        PropertyToken tokenContract = PropertyToken(property.tokenContract);

        // Burn tokens from seller
        tokenContract.burn(msg.sender, tokens);

        // Update balance tracking
        tokenBalances[msg.sender][propertyId] -= tokens;

        // Calculate refund
        uint256 refundAmount = property.tokenPrice * tokens;

        // Update available tokens
        property.availableTokens += tokens;

        // Transfer refund to seller
        payable(msg.sender).transfer(refundAmount);

        emit TokensSold(
            propertyId,
            msg.sender,
            tokens,
            refundAmount,
            blockhash(block.number - 1)
        );
    }

    /// @notice Get token balance for a user and property
    /// @param user User address
    /// @param propertyId Property ID
    /// @return Balance of tokens
    function getTokenBalance(address user, uint256 propertyId)
        external
        view
        returns (uint256)
    {
        return tokenBalances[user][propertyId];
    }

    /// @notice Get property details
    /// @param propertyId Property ID
    /// @return Property struct
    function getProperty(uint256 propertyId)
        external
        view
        returns (Property memory)
    {
        return properties[propertyId];
    }

    /// @notice Deactivate a property (admin only)
    /// @param propertyId Property ID
    function deactivateProperty(uint256 propertyId) external onlyAdmin {
        require(properties[propertyId].isActive, "Property already inactive");
        properties[propertyId].isActive = false;
        emit PropertyDeactivated(propertyId);
    }

    /// @notice Update admin address (admin only)
    /// @param newAdmin New admin address
    function updateAdmin(address newAdmin) external onlyAdmin {
        require(newAdmin != address(0), "Invalid address");
        admin = newAdmin;
    }

    /// @notice Withdraw contract balance (admin only, emergency)
    function withdraw() external onlyAdmin {
        payable(admin).transfer(address(this).balance);
    }

    /// @notice Set KYC verification status for a user (admin only)
    /// @param user User address
    /// @param isVerified Verification status
    function setKYCStatus(address user, bool isVerified) external onlyAdmin {
        require(user != address(0), "Invalid address");
        kycVerified[user] = isVerified;
        emit KYCStatusUpdated(user, isVerified);
    }

    /// @notice Batch set KYC verification status (admin only)
    /// @param users Array of user addresses
    /// @param statuses Array of verification statuses
    function batchSetKYCStatus(address[] calldata users, bool[] calldata statuses) external onlyAdmin {
        require(users.length == statuses.length, "Array length mismatch");
        for (uint256 i = 0; i < users.length; i++) {
            require(users[i] != address(0), "Invalid address");
            kycVerified[users[i]] = statuses[i];
            emit KYCStatusUpdated(users[i], statuses[i]);
        }
    }

    /// @notice Check KYC verification status
    /// @param user User address
    /// @return Whether the user is KYC verified
    function isKYCVerified(address user) external view returns (bool) {
        return kycVerified[user];
    }
}
