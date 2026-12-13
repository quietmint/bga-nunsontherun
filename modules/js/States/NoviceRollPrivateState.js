export class NoviceRollPrivateState {
  constructor(game, bga) {
    this.game = game;
    this.bga = bga;
  }

  onEnteringState(args, isCurrentPlayerActive) {
    if (isCurrentPlayerActive) {
      // Actions
      if (args.heard) {
        this.bga.statusBar.addActionButton(_("Confirm (Noise)"), () => this.game.performActionWrapper("actConfirm"), { color: "red" });
      } else {
        const confirmEl = this.bga.statusBar.addActionButton(_("Confirm"), () => this.game.performActionWrapper("actConfirm"));
        const seconds = this.bga.userPreferences.get(101);
        if (seconds) {
          this.game.confirmTimer(confirmEl, seconds);
        }
      }
      if (args.blessing == "adjust") {
        this.bga.statusBar.addActionButton(_("Blessing: -1"), () => this.game.performActionWrapper("actBlessingAdjust"), { color: "secondary" });
      } else if (args.blessing == "reroll") {
        this.bga.statusBar.addActionButton(_("Blessing: Reroll"), () => this.game.performActionWrapper("actBlessingReroll"), { color: "secondary" });
      }

      // Board
      const boardEl = document.getElementById("notr-board");
      for (const location in args.possible) {
        const role = args.possible[location][0];
        boardEl.insertAdjacentHTML("beforeend", `<div id="notr-possible-${location}" class="notr-noclick notr-possible notr-possible-${role} notr-${location}"><span class="notr-icon notr-icon-noise"></span></div>`);
      }
    }
  }

  onLeavingState(args, isCurrentPlayerActive) {
    this.game.confirmTimerClear();
    const containerEl = document.getElementById("notr-roll");
    if (containerEl != null) {
      containerEl.remove();
    }

    // Cleanup board possible noise
    const boardEl = document.getElementById("notr-board");
    for (const el of boardEl.querySelectorAll(".notr-possible")) {
      el.remove();
    }
  }
}
