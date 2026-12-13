<?php

declare(strict_types=1);

namespace Bga\Games\NunsOnTheRun\States;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\NunsOnTheRun\Game;

class NoviceRecapGameState extends GameState
{
	function __construct(
		protected Game $game,
	) {
		parent::__construct(
			$game,
			id: 20,
			type: StateType::GAME,
			description: clienttranslate('Novices must take their turns'),
		);
	}

	public function onEnteringState()
	{
		$novices = $this->game->getNoviceList();
		$nuns = $this->game->getNunList();
		$winners = [];
		foreach ($novices as &$novice) {
			// Notify each novice's move type
			$message = '';
			if ($novice->move->action == 'stand') {
				$message = clienttranslate('${player_name} stands still (${noiseText} noise)');
			} else if ($novice->move->action == 'sneak') {
				$message = clienttranslate('${player_name} sneaks (${noiseText} noise)');
			} else if ($novice->move->action == 'walk') {
				$message = clienttranslate('${player_name} walks (${noiseText} noise)');
			} else if ($novice->move->action == 'run') {
				$message = clienttranslate('${player_name} runs (${noiseText} noise)');
			}
			$this->bga->notify->all('noviceAction', $message, [
				'preserve' => ['player_id', 'recap'],
				'action' => $novice->move->action,
				'actionName' => $novice->move->actionName,
				'noiseText' => $novice->move->noiseAction > 0 ? "+" . $novice->move->noiseAction : $novice->move->noiseAction,
				'player_id' => $novice->playerId,
				'player_name' => $novice->playerName,
				'recap' => true,
			]);

			// Notify when the novice is visible/vanishes
			$oldSpaceId = $novice->move->start;
			$oldVisible = $nuns->isRoomVisible($novice->move->startRoom);
			foreach ($novice->move->spaces as $spaceId) {
				$visible = $nuns->isRoomVisible($this->game->board->getRoomId($spaceId));
				if ($visible) {
					$this->bga->notify->all('noviceMove', clienttranslate('${player_name} is visible at ${visibleLocation}'), [
						'preserve' => ['player_id', 'recap'],
						'player_id' => $novice->playerId,
						'player_name' => $novice->playerName,
						'recap' => true,
						'visibleLocation' => $spaceId,
					]);
				} else if ($oldVisible) {
					if ($novice->move->caught) {
						// Caught novices don't leave vanish tokens
						$this->bga->notify->all('noviceMove', '', [
							'preserve' => ['location', 'player_id', 'recap'],
							'location' => $novice->startLocation,
							'player_id' => $novice->playerId,
							'recap' => true,
						]);
					} else {
						$this->bga->notify->all('noviceVanish', clienttranslate('${player_name} vanishes at ${vanishLocation}'), [
							'preserve' => ['player_id', 'recap'],
							'player_id' => $novice->playerId,
							'player_name' => $novice->playerName,
							'recap' => true,
							'vanishLocation' => $oldSpaceId,
						]);
					}
				}
				$oldSpaceId = $spaceId;
				$oldVisible = $visible;
			}

			if ($novice->move->caught) {
				if (!$novice->caught) {
					$this->bga->notify->all('noviceCaught', clienttranslate('${player_name} is back on the run'), [
						'preserve' => ['caught', 'player_id', 'recap'],
						'caught' => $novice->caught,
						'player_id' => $novice->playerId,
						'player_name' => $novice->playerName,
						'recap' => true,
					]);
				}
			} else {
				// Notify blessing
				// TODO!
				if ($novice->move->blessing) {
					$this->bga->notify->all('blessing', clienttranslate('${player_name} uses a blessing to make less noise'), [
						'preserve' => ['player_id', 'recap'],
						'player_id' => $novice->playerId,
						'player_name' => $novice->playerName,
						'recap' => true,
					]);

					$this->bga->notify->all('blessing', clienttranslate('${player_name} uses a blessing to reroll'), [
						'preserve' => ['player_id', 'recap'],
						'player_id' => $novice->playerId,
						'player_name' => $novice->playerName,
						'recap' => true,
					]);
				}

				if ($novice->hasWish && $novice->location == $novice->startLocation) {
					// We have a winner!
					$caughtTimes = $this->bga->playerStats->get('caughtTimes', $novice->playerId);
					$this->bga->notify->all('noviceRecap', clienttranslate('${player_name} returns to ${startLocation} with their secret wish (caught ${caughtTimes} times)'), [
						'preserve' => ['player_id', 'recap'],
						'caughtTimes' => $caughtTimes,
						'player_id' => $novice->playerId,
						'player_name' => $novice->playerName,
						'recap' => true,
						'startLocation' => $novice->startLocation,
					]);
					$winners[$novice->playerId] = [
						'caughtTimes' => $caughtTimes,
						'playerName' => $novice->playerName
					];
				} else if ($novice->move->getNoiseTotal() != null) {
					// Notify noise
					$this->bga->notify->all('noviceRoll', clienttranslate('${player_name} rolls ${roll} and makes noise ${noiseTotal} spaces away'), [
						'preserve' => ['player_id', 'recap'],
						'noiseTotal' => $novice->move->getNoiseTotal(),
						'player_id' => $novice->playerId,
						'player_name' => $novice->playerName,
						'recap' => true,
						'roll' => $novice->move->noiseRoll,
					]);
					if (!empty($novice->move->tokens)) {
						foreach ($novice->move->tokens as $token) {
							if ($token->type == 'noise') {
								$this->bga->notify->all('noviceNoise', clienttranslate('${player_name} makes noise at ${noiseLocation}'), [
									'preserve' => ['player_id', 'recap'],
									'noiseLocation' => $token->location,
									'player_id' => $novice->playerId,
									'player_name' => $novice->playerName,
									'recap' => true,
								]);
							}
						}
					}
				}
			}
		}

		if (!empty($winners)) {
			$this->game->winGame($winners, 'novice');
			return EndGameState::class;
		} else {
			return NunChoiceMultiState::class;
		}
	}
}
