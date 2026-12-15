// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

/// @title AjoCircle — on-chain rotating savings circles (ajo / esusu)
/// @notice DRAFT for the MetaEarth HARBOR hackathon (team Kingz Harbor).
///         Testnet only. NOT audited. Contributions are in the chain's
///         native token (MEC on ME Network testnet).
/// @dev One contract holds many circles. Each circle has fixed rules set
///      at creation. The contract holds the pot between contribution and
///      payout — the creator never holds members' money.
contract AjoCircle {
    struct Circle {
        address creator;
        string name;
        uint256 contribution; // fixed amount per member per round (wei)
        uint256 roundDuration; // seconds per round
        uint256 maxMembers;
        address[] members; // join order == payout order
        uint256 currentRound; // 1-based; 0 = not started
        uint256 roundDeadline; // contributions for current round due by this time
        uint256 pot; // native token held for the current round
        bool active;
        uint256 createdAt;
    }

    uint256 public nextCircleId;

    mapping(uint256 => Circle) private circles;
    mapping(uint256 => mapping(address => bool)) public isMember;
    mapping(uint256 => mapping(address => bool)) public isVerified;
    // last round a member paid for (0 = never)
    mapping(uint256 => mapping(address => uint256)) public paidRounds;
    // circle => round => number of members who paid
    mapping(uint256 => mapping(uint256 => uint256)) public roundPaidCount;

    event CircleCreated(
        uint256 indexed circleId,
        address indexed creator,
        string name,
        uint256 contribution,
        uint256 roundDuration,
        uint256 maxMembers
    );
    event MemberVerified(uint256 indexed circleId, address indexed member);
    event Joined(uint256 indexed circleId, address indexed member);
    event Contributed(
        uint256 indexed circleId,
        address indexed member,
        uint256 indexed round,
        uint256 amount
    );
    event Payout(
        uint256 indexed circleId,
        address indexed recipient,
        uint256 indexed round,
        uint256 amount
    );

    bool private locked;

    modifier nonReentrant() {
        require(!locked, "AjoCircle: reentrant call");
        locked = true;
        _;
        locked = false;
    }

    modifier circleExists(uint256 circleId) {
        require(circleId < nextCircleId, "AjoCircle: no such circle");
        _;
    }

    modifier onlyCreator(uint256 circleId) {
        require(
            circles[circleId].creator == msg.sender,
            "AjoCircle: only creator"
        );
        _;
    }

    /// @notice Create a circle. The creator is member 1 and verified.
    function createCircle(
        string calldata name,
        uint256 contribution,
        uint256 roundDuration,
        uint256 maxMembers
    ) external returns (uint256 circleId) {
        require(bytes(name).length > 0, "AjoCircle: empty name");
        require(contribution > 0, "AjoCircle: contribution is zero");
        require(roundDuration > 0, "AjoCircle: round is zero");
        require(maxMembers >= 2, "AjoCircle: need at least 2 members");

        circleId = nextCircleId;
        nextCircleId++;

        Circle storage c = circles[circleId];
        c.creator = msg.sender;
        c.name = name;
        c.contribution = contribution;
        c.roundDuration = roundDuration;
        c.maxMembers = maxMembers;
        c.members.push(msg.sender);
        c.currentRound = 1;
        c.roundDeadline = block.timestamp + roundDuration;
        c.active = true;
        c.createdAt = block.timestamp;

        isMember[circleId][msg.sender] = true;
        isVerified[circleId][msg.sender] = true;

        emit CircleCreated(
            circleId,
            msg.sender,
            name,
            contribution,
            roundDuration,
            maxMembers
        );
    }

    /// @notice Creator allowlists a verified person (ME ID checked off-chain).
    function addVerifiedMember(uint256 circleId, address member)
        external
        circleExists(circleId)
        onlyCreator(circleId)
    {
        require(member != address(0), "AjoCircle: zero address");
        require(!isMember[circleId][member], "AjoCircle: already a member");
        isVerified[circleId][member] = true;
        emit MemberVerified(circleId, member);
    }

    /// @notice Join before round 1 has any contribution. No joining later.
    function joinCircle(uint256 circleId)
        external
        circleExists(circleId)
    {
        Circle storage c = circles[circleId];
        require(c.active, "AjoCircle: circle closed");
        require(isVerified[circleId][msg.sender], "AjoCircle: not verified");
        require(!isMember[circleId][msg.sender], "AjoCircle: already a member");
        require(c.members.length < c.maxMembers, "AjoCircle: circle full");
        require(
            c.currentRound == 1 && roundPaidCount[circleId][1] == 0,
            "AjoCircle: round 1 already started"
        );

        c.members.push(msg.sender);
        isMember[circleId][msg.sender] = true;
        emit Joined(circleId, msg.sender);
    }

    /// @notice Pay exactly the fixed contribution for the current round.
    function contribute(uint256 circleId)
        external
        payable
        nonReentrant
        circleExists(circleId)
    {
        Circle storage c = circles[circleId];
        require(c.active, "AjoCircle: circle closed");
        require(isMember[circleId][msg.sender], "AjoCircle: not a member");
        require(
            paidRounds[circleId][msg.sender] < c.currentRound,
            "AjoCircle: already paid this round"
        );
        require(
            msg.value == c.contribution,
            "AjoCircle: must pay exactly the contribution"
        );

        paidRounds[circleId][msg.sender] = c.currentRound;
        roundPaidCount[circleId][c.currentRound]++;
        c.pot += msg.value;

        emit Contributed(circleId, msg.sender, c.currentRound, msg.value);
    }

    /// @notice Pay the whole pot to the member whose turn it is.
    ///         Callable by anyone once every member has paid this round.
    function payoutRound(uint256 circleId)
        external
        nonReentrant
        circleExists(circleId)
    {
        Circle storage c = circles[circleId];
        require(c.active, "AjoCircle: circle closed");
        require(
            roundPaidCount[circleId][c.currentRound] == c.members.length,
            "AjoCircle: not everyone has paid"
        );

        address recipient = c.members[(c.currentRound - 1) % c.members.length];
        uint256 amount = c.pot;

        // Effects before interaction.
        c.pot = 0;
        uint256 roundPaid = c.currentRound;
        c.currentRound++;
        if (c.currentRound > c.members.length) {
            c.active = false; // every member has received the pot once
        } else {
            c.roundDeadline = block.timestamp + c.roundDuration;
        }

        (bool ok, ) = recipient.call{value: amount}("");
        require(ok, "AjoCircle: payout failed");

        emit Payout(circleId, recipient, roundPaid, amount);
    }

    // ---- Views (for the app) ----

    function getCircle(uint256 circleId)
        external
        view
        circleExists(circleId)
        returns (Circle memory)
    {
        return circles[circleId];
    }

    function getMembers(uint256 circleId)
        external
        view
        circleExists(circleId)
        returns (address[] memory)
    {
        return circles[circleId].members;
    }

    /// @notice Who receives the current round's pot.
    function nextRecipient(uint256 circleId)
        external
        view
        circleExists(circleId)
        returns (address)
    {
        Circle storage c = circles[circleId];
        require(c.members.length > 0, "AjoCircle: no members");
        return c.members[(c.currentRound - 1) % c.members.length];
    }

    /// @notice Has this member paid for the current round?
    function hasPaidThisRound(uint256 circleId, address member)
        external
        view
        circleExists(circleId)
        returns (bool)
    {
        return paidRounds[circleId][member] >= circles[circleId].currentRound;
    }
}
