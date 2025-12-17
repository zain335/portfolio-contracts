// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {
  IGovernor, Governor
} from "@openzeppelin/contracts/governance/Governor.sol";
import {GovernorCountingSimple} from
  "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
import {GovernorVotes} from
  "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import {GovernorVotesQuorumFraction} from
  "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import {GovernorTimelockControl} from
  "@openzeppelin/contracts/governance/extensions/GovernorTimelockControl.sol";
import {TimelockController} from
  "@openzeppelin/contracts/governance/TimelockController.sol";
import {IVotes} from "@openzeppelin/contracts/governance/utils/IVotes.sol";

contract LamboDAO is
  Governor,
  GovernorCountingSimple,
  GovernorVotes,
  GovernorVotesQuorumFraction,
  GovernorTimelockControl
{
  uint256 vDelay;
  uint256 vPeriod;
  uint256 pThreshold;

  constructor(
    IVotes _token,
    TimelockController _timelock,
    uint256 _quorum,
    uint256 _votingPeriod,
    uint256 _votingDelay,
    uint256 _proposalThreshold
  )
    Governor("AmboGovernor")
    GovernorVotes(_token)
    GovernorVotesQuorumFraction(_quorum)
    GovernorTimelockControl(_timelock)
  {
    vDelay = _votingDelay;
    vPeriod = _votingPeriod;
    pThreshold = _proposalThreshold;
  }

  /**
   * Governance Token clock has been set to timestamp instead of blocknumber
   * So need to set votingDelay and votingPeriod in timestamp
   */
  function votingDelay() public view override returns (uint256) {
    return vDelay; // 1 days
  }

  function votingPeriod() public view override returns (uint256) {
    return vPeriod; // 1 weeks
  }

  function proposalThreshold() public view override returns (uint256) {
    return pThreshold;
  }

  function getVotes(address account, uint256 timepoint)
    public
    view
    override
    returns (uint256)
  {
    return super.getVotes(account, timepoint);
  }

  // The functions below are overrides required by Solidity.

  function state(uint256 proposalId)
    public
    view
    override(Governor, GovernorTimelockControl)
    returns (ProposalState)
  {
    return super.state(proposalId);
  }

  function proposalNeedsQueuing(uint256 proposalId)
    public
    view
    virtual
    override(Governor, GovernorTimelockControl)
    returns (bool)
  {
    return super.proposalNeedsQueuing(proposalId);
  }

  function _queueOperations(
    uint256 proposalId,
    address[] memory targets,
    uint256[] memory values,
    bytes[] memory calldatas,
    bytes32 descriptionHash
  ) internal override(Governor, GovernorTimelockControl) returns (uint48) {
    return super._queueOperations(
      proposalId, targets, values, calldatas, descriptionHash
    );
  }

  function _executeOperations(
    uint256 proposalId,
    address[] memory targets,
    uint256[] memory values,
    bytes[] memory calldatas,
    bytes32 descriptionHash
  ) internal override(Governor, GovernorTimelockControl) {
    super._executeOperations(
      proposalId, targets, values, calldatas, descriptionHash
    );
  }

  function _cancel(
    address[] memory targets,
    uint256[] memory values,
    bytes[] memory calldatas,
    bytes32 descriptionHash
  ) internal override(Governor, GovernorTimelockControl) returns (uint256) {
    return super._cancel(targets, values, calldatas, descriptionHash);
  }

  function _executor()
    internal
    view
    override(Governor, GovernorTimelockControl)
    returns (address)
  {
    return super._executor();
  }
}
