// SPDX-License-Identifier: MIT
pragma solidity 0.8.25;
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract WagerManager is ReentrancyGuard {
    address public owner;
    uint256 public platformFeePercentage;
    uint256 public penalityPercentage;
    uint256 public lockTime = 10 minutes;

    struct Game {
        uint256 gameId;
        address playerOne;
        address playerTwo;
        uint256 stakedWager;
        bool isCompleted;
        address winner;
    }

    struct WagerClearance {
        uint256 gameId;
        uint256 amount;
        uint256 unlockTime;
        bool onHold;
    }

    mapping(uint256 => Game) public games;
    mapping(address => uint256) public balance;
    mapping(address => WagerClearance[]) public clearanceList;

    constructor(
        uint256 _platformFeePercentage,
        uint256 _penalityPercentage,
        uint256 _lockTime
    ) {
        owner = msg.sender;
        platformFeePercentage = _platformFeePercentage;
        penalityPercentage = _penalityPercentage;
        lockTime = _lockTime * 1 minutes;
    }

    modifier _onlyOwner() {
        require(msg.sender == owner, "Access restricted");
        _;
    }

    modifier _gameExist(uint256 _gameId) {
        require(
            games[_gameId].playerOne != address(0) &&
                games[_gameId].playerTwo != address(0) &&
                games[_gameId].stakedWager != 0,
            "Game with given id does not exist"
        );
        _;
    }

    modifier _gameNotExist(uint256 _gameId) {
        require(
            games[_gameId].playerOne == address(0) &&
                games[_gameId].playerTwo == address(0) &&
                games[_gameId].stakedWager == 0,
            "Game with given id already exist"
        );
        _;
    }

    /**
     * @notice Starts a new game with the given game ID, players, and wager amount.
     * @param _gameId The unique identifier for the game.
     * @param _playerOne The address of the first player.
     * @param _playerTwo The address of the second player.
     * @param _wagerAmount The amount wagered by each player.
     */
    function startGame(
        uint256 _gameId,
        address _playerOne,
        address _playerTwo,
        uint256 _wagerAmount
    ) external _onlyOwner _gameNotExist(_gameId) {
        require(_playerOne != _playerTwo, "Invalid players addresses");
        require(
            balance[_playerOne] >= _wagerAmount,
            "Insufficient funds for player one"
        );
        require(
            balance[_playerTwo] >= _wagerAmount,
            "Insufficient funds for player two"
        );

        balance[_playerOne] -= _wagerAmount;
        balance[_playerTwo] -= _wagerAmount;
        games[_gameId] = Game(
            _gameId,
            _playerOne,
            _playerTwo,
            _wagerAmount * 2,
            false,
            address(0x00)
        );

        Game memory game = games[_gameId];
        emit GameEvent(
            game.gameId,
            game.playerOne,
            game.playerTwo,
            game.stakedWager,
            game.isCompleted,
            game.winner
        );
    }

    /**
     * @notice Ends a game with the given game ID and declares the winner.
     * @param _gameId The unique identifier for the game.
     * @param _winner The address of the winning player.
     */
    function endGame(uint256 _gameId, address _winner)
        external
        _onlyOwner
        _gameExist(_gameId)
    {
        Game storage game = games[_gameId];

        require(!game.isCompleted, "Game already completed");
        require(
            game.playerOne == _winner || game.playerTwo == _winner,
            "Invalid winner"
        );

        game.isCompleted = true;
        game.winner = _winner;

        uint256 netAmount = game.stakedWager -
            (platformFeePercentage * game.stakedWager) /
            100;
        balance[_winner] += netAmount;

        clearanceList[_winner].push(
            WagerClearance(
                game.gameId,
                netAmount,
                block.timestamp + lockTime,
                false
            )
        );

        emit GameEvent(
            game.gameId,
            game.playerOne,
            game.playerTwo,
            game.stakedWager,
            game.isCompleted,
            game.winner
        );
    }

    /**
     * @notice Declares a draw for a game with the given game ID, redistributing the wager amount minus a penalty.
     * @param _gameId The unique identifier for the game.
     */
    function drawGame(uint256 _gameId) external _onlyOwner _gameExist(_gameId) {
        Game storage game = games[_gameId];
        require(!game.isCompleted, "Game already completed");
        uint256 wagerAmount = game.stakedWager / 2;
        uint256 penaltyAmount = (penalityPercentage * wagerAmount) / 100;
        balance[game.playerOne] += wagerAmount - penaltyAmount;
        balance[game.playerTwo] += wagerAmount - penaltyAmount;
        game.isCompleted = true;

        emit GameEvent(
            game.gameId,
            game.playerOne,
            game.playerTwo,
            game.stakedWager,
            game.isCompleted,
            game.winner
        );
    }

    function withdraw(uint256 _amount) external nonReentrant {
        WagerClearance[] storage userClearnceList = clearanceList[msg.sender];
        uint256 pendingFunds = 0;
        for (uint256 i; i < userClearnceList.length; i++) {
            if (
                userClearnceList[i].unlockTime > block.timestamp ||
                userClearnceList[i].onHold
            ) {
                pendingFunds += userClearnceList[i].amount;
            } else {
                userClearnceList[i] = userClearnceList[
                    userClearnceList.length - 1
                ];
                userClearnceList.pop();
                i--;
            }
        }
        require(
            balance[msg.sender] - pendingFunds >= _amount,
            "Insufficient funds"
        );
        balance[msg.sender] -= _amount;

        (bool success, ) = msg.sender.call{value: _amount}("");
        require(success, "Withdrawl transaction failed");

        emit Transfer(msg.sender, _amount);
    }

    function availableBalance() external view returns (uint256) {
        WagerClearance[] memory userClearnceList = clearanceList[msg.sender];
        uint256 pendingFunds = 0;
        for (uint256 i; i < userClearnceList.length; i++) {
            if (
                userClearnceList[i].unlockTime > block.timestamp ||
                userClearnceList[i].onHold
            ) {
                pendingFunds += userClearnceList[i].amount;
            }
        }

        return balance[msg.sender] - pendingFunds;
    }

    function holdGameReward(uint256 _gameId, bool _hold) external _onlyOwner {
        WagerClearance[] storage userClearnceList = clearanceList[msg.sender];
        for (uint256 i; i < userClearnceList.length; i++) {
            if (userClearnceList[i].gameId == _gameId) {
                userClearnceList[i].onHold = _hold;
                break;
            }
        }
    }

    function setLockTime(uint256 _lockTime) external _onlyOwner {
        require(_lockTime > 0, "Invalid lock time");
        lockTime = _lockTime;
    }

    /**
     * @notice Fallback function to receive Ether and update the sender's balance.
     */
    receive() external payable {
        balance[msg.sender] += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    /**
     * @notice Event emitted whenever a game state changes.
     * @param gameId The unique identifier for the game.
     * @param playerOne The address of the first player.
     * @param playerTwo The address of the second player.
     * @param stakedWager The total amount staked by both players.
     * @param isCompleted Boolean indicating whether the game is completed.
     * @param winner The address of the winning player (if any).
     */
    event GameEvent(
        uint256 gameId,
        address playerOne,
        address playerTwo,
        uint256 stakedWager,
        bool isCompleted,
        address winner
    );

    /**
     * @notice Event emitted whenever a transfer occurs.
     * @param recipient The address receiving the funds.
     * @param amount The amount of funds transferred.
     */
    event Transfer(address recipient, uint256 amount);

    /**
     * @notice Event emitted whenever a deposit occurs.
     * @param sender The address sending the funds.
     * @param amount The amount of funds deposited.
     */
    event Deposit(address sender, uint256 amount);
}

