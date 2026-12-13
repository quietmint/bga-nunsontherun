/**
 *------
 * BGA framework: Gregory Isabelli & Emmanuel Colin & BoardGameArena
 * NunsOnTheRun implementation : © quietmint
 *
 * This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
 * See http://en.boardgamearena.com/#!doc/Studio for more information.
 * -----
 */

import { NextRoundGameState } from "./States/NextRoundGameState.js";
import { NoviceCaughtPrivateState } from "./States/NoviceCaughtPrivateState.js";
import { NoviceMovePrivateState } from "./States/NoviceMovePrivateState.js";
import { NoviceNoisePrivateState } from "./States/NoviceNoisePrivateState.js";
import { NoviceRollPrivateState } from "./States/NoviceRollPrivateState.js";
import { NunChoiceMultiState } from "./States/NunChoiceMultiState.js";
import { NunMovePlayerState } from "./States/NunMovePlayerState.js";
import { NunPathPlayerState } from "./States/NunPathPlayerState.js";
import { NunRollPlayerState } from "./States/NunRollPlayerState.js";
import { RolesMultiState } from "./States/RolesMultiState.js";

export class Game {
  constructor(bga) {
    console.log("Nuns on the Run!");
    this.bga = bga;
    this.bga.states.logger = console.log;
    this.bga.states.register("NextRoundGameState", new NextRoundGameState(this, bga));
    this.bga.states.register("NoviceCaughtPrivateState", new NoviceCaughtPrivateState(this, bga));
    this.bga.states.register("NoviceMovePrivateState", new NoviceMovePrivateState(this, bga));
    this.bga.states.register("NoviceNunNoisePrivateState", new NoviceNoisePrivateState(this, bga));
    this.bga.states.register("NoviceOwnNoisePrivateState", new NoviceNoisePrivateState(this, bga));
    this.bga.states.register("NoviceRollPrivateState", new NoviceRollPrivateState(this, bga));
    this.bga.states.register("NunChoiceMultiState", new NunChoiceMultiState(this, bga));
    this.bga.states.register("NunMovePlayerState", new NunMovePlayerState(this, bga));
    this.bga.states.register("NunPathPlayerState", new NunPathPlayerState(this, bga));
    this.bga.states.register("NunRollPlayerState", new NunRollPlayerState(this, bga));
    this.bga.states.register("RolesMultiState", new RolesMultiState(this, bga));

    this.classLocations = ["notr-offset"];
    for (let i = 1; i <= 155; i++) {
      this.classLocations.push("notr-" + i);
    }
  }

  isNovice() {
    const playerId = this.bga.players.getCurrentPlayerId();
    return this.gamedatas.novices[playerId] != null;
  }

  getNovice(playerId) {
    if (playerId == null) {
      playerId = this.bga.players.getCurrentPlayerId();
    }
    return this.gamedatas.novices[playerId];
  }

  getNun(role) {
    return this.gamedatas.nuns[role];
  }

  isNun() {
    const playerId = this.bga.players.getCurrentPlayerId();
    return this.gamedatas.nuns.abbess.playerId == playerId || this.gamedatas.nuns.prioress.playerId == playerId;
  }

  setup(gamedatas) {
    this.gamedatas = gamedatas;
    console.log("Setup", gamedatas);
    this.setupBoard();
    this.setupPanels();
    const stateName = this.bga.states.getCurrentMainStateName();
    if (stateName == "gameEnd") {
      this.setupReplay();
      this.setupNotes();
    }
    this.setupNotifications();
    if (gamedatas.round == gamedatas.roundMax) {
      this.bga.gameArea.addLastTurnBanner();
    }
  }

  setupMeters() {
    this.bga.gameArea.getElement().insertAdjacentHTML("beforeend", `<div id="notr-meters"></div>`);
    const meterEl = document.getElementById("notr-board");
  }

  setupBoard() {
    let boardEl = document.getElementById("notr-board");
    if (boardEl == null) {
      this.bga.gameArea.getElement().insertAdjacentHTML(
        "beforeend",
        `<div id="notr-meters">
  <div class="notr-meter notr-meter-caught">
      <div class="notr-label">${_("Caught")}:</div>
      <div class="notr-value"><span id="notr-meter-caught">${this.gamedatas.caught}</span> / ${this.gamedatas.caughtGoal}</div>
  </div>
  <div class="notr-meter notr-meter-round">
      <div class="notr-label">${_("Round")}:</div>
      <div class="notr-value"><span id="notr-meter-round">${this.gamedatas.round}</span> / ${this.gamedatas.roundMax}</div>
  </div>
</div>
<div id="notr-board"></div>`,
      );
      boardEl = document.getElementById("notr-board");
    }
    const playerId = this.bga.players.getCurrentPlayerId();

    // Novices
    Object.values(this.gamedatas.novices).forEach((novice) => {
      boardEl.insertAdjacentHTML("beforeend", `<div id="notr-novice-${novice.playerId}" class="notr-player notr-player-${novice.color} notr-${novice.location}" title="${novice.playerName}"></div>`);
      this.playerOffset(boardEl, novice.location);
      if (novice.playerId == playerId) {
        document.getElementById(`notr-novice-${novice.playerId}`).classList.add("notr-player-me");
        this.addMyStart(boardEl, novice);
        if (!novice.hasKey) {
          this.addMyKey(boardEl, novice);
        }
        if (!novice.hasWish) {
          this.addMyWish(boardEl, novice);
        }
      }
      if (novice.move && novice.move.tokens) {
        for (const token of novice.move.tokens) {
          if (!token.history) {
            if (token.type == "noise") {
              this.addNoviceNoise(novice, token.location);
            } else if (token.type == "vanish") {
              this.addNoviceVanish(novice, token.location);
            }
          }
        }
      }
    });

    // Nuns
    Object.values(this.gamedatas.nuns).forEach((nun) => {
      const title = this.bga.gameui.format_string(_("${roleName} ${player_name}"), {
        roleName: this.emoji(nun.role) + _(nun.roleName),
        player_name: nun.playerName,
      });
      boardEl.insertAdjacentHTML("beforeend", `<div id="notr-nun-${nun.role}" class="notr-player notr-player-${nun.color} notr-${nun.location}" title="${title}"></div>`);
      this.playerOffset(boardEl, nun.location);
      if (nun.playerId == playerId) {
        document.getElementById(`notr-nun-${nun.role}`).classList.add("notr-player-me");
      }
      if (nun.path) {
        this.bga.gameui.addTooltipHtml(`notr-nun-${nun.role}`, `<div class="notr-path-image notr-path-${nun.path.path}"></div>`);
        for (const space of nun.path.spaces) {
          boardEl.insertAdjacentHTML("beforeend", `<div class="notr-path notr-path-${nun.role} notr-path-${nun.path.color} notr-${space}"></div>`);
        }
      }
      if (nun.move && nun.move.tokens) {
        for (const token of nun.move.tokens) {
          if (!token.history) {
            if (token.type == "noise") {
              const novice = this.getNovice(token.playerId);
              this.addNoviceNoise(novice, token.location);
            }
          }
        }
      }
    });
  }

  setupReplay() {
    // Remove nun's path
    const boardEl = document.getElementById("notr-board");
    boardEl.querySelectorAll(".notr-path").forEach((el) => el.remove());

    // Add my key, wish
    Object.values(this.gamedatas.novices).forEach((novice) => {
      const myStartEl = document.getElementById(`notr-my-start-${novice.playerId}`);
      if (myStartEl == null) {
        this.addMyStart(boardEl, novice);
      }
      const myKeyEl = document.getElementById(`notr-my-key-${novice.playerId}`);
      if (myKeyEl == null) {
        this.addMyKey(boardEl, novice);
      }
      const myWishEl = document.getElementById(`notr-my-wish-${novice.playerId}`);
      if (myWishEl == null) {
        this.addMyWish(boardEl, novice);
      }
    });

    let markers = "";
    for (let i = 0.5; i <= this.gamedatas.round + 0.5; i += 0.5) {
      const label = i == Math.floor(i) ? `label="${i}"` : "";
      markers += `<option value="${i}" ${label}></option>`;
    }
    document.getElementById("page-title").insertAdjacentHTML(
      "beforeend",
      `<div id="notr-replay">
  <a href="#" class="action-button bgabutton bgabutton_blue" id="notr-replay-button"><span id="notr-replay-icon" class="notr-icon notr-icon-play"></span> ${_("Watch replay")}</a>
  <div id="notr-range-wrap">
    <input type="range" id="notr-replay-range" list="notr-replay-markers" step="0.5" min="0.5" max="${this.gamedatas.round}.5" value="${this.gamedatas.round}.5" />
    <datalist id="notr-replay-markers">${markers}</datalist>
  </div>
</div>`,
    );

    const rangeEl = document.getElementById("notr-replay-range");
    rangeEl.addEventListener("input", (event) => {
      this.bga.gameui.pageheader.showSectionFromButton("pageheader_gameview");
      this.replayPause();
      this.replayShow(event.target.value);
    });

    this.replayTimer = null;
    const buttonEl = document.getElementById("notr-replay-button");
    const iconEl = document.getElementById("notr-replay-icon");
    buttonEl.addEventListener("click", (event) => {
      if (this.replayTimer) {
        this.replayPause();
      } else {
        this.bga.gameui.pageheader.showSectionFromButton("pageheader_gameview");
        iconEl.classList.remove("notr-icon-play");
        iconEl.classList.add("notr-icon-pause");
        if (rangeEl.value == rangeEl.max) {
          this.replayShow(0);
          this.replayTimer = setTimeout(() => {
            this.replayPlay();
          }, 1500);
        } else {
          this.replayPlay();
        }
      }
    });
  }

  replayPlay() {
    console.log("replayPlay");
    this.replayTimer = null;
    const rangeEl = document.getElementById("notr-replay-range");
    if (rangeEl.value == rangeEl.max) {
      this.replayPause();
    } else {
      rangeEl.value = Number(rangeEl.value) + 0.5;
      this.replayShow(rangeEl.value);
      this.replayTimer = setTimeout(() => {
        this.replayPlay();
      }, 1500);
    }
  }

  replayPause() {
    console.log("replayPause");
    if (this.replayTimer) {
      clearTimeout(this.replayTimer);
    }
    this.replayTimer = null;
    const iconEl = document.getElementById("notr-replay-icon");
    iconEl.classList.remove("notr-icon-pause");
    iconEl.classList.add("notr-icon-play");
  }

  replayShow(round) {
    const roundNovice = Math.floor(round);
    const roundNun = Math.floor(round - 0.5);
    console.log("replayShow", round);
    // Update the range input
    const rangeEl = document.getElementById("notr-replay-range");
    rangeEl.value = round;

    // Update the notepads
    document.querySelectorAll("#notr-notes .notr-highlight").forEach((el) => el.classList.remove("notr-highlight"));
    document.querySelectorAll(`#notr-notes .notr-line[data-round="${roundNovice}"]`).forEach((el) => el.classList.add("notr-highlight"));

    // Clear tokens
    const tokens = [];
    let els = document.getElementsByClassName("notr-noise");
    while (els.length > 0) {
      els[0].remove();
    }
    els = document.getElementsByClassName("notr-vanish");
    while (els.length > 0) {
      els[0].remove();
    }

    // Move novices
    const boardEl = document.getElementById("notr-board");
    Object.values(this.gamedatas.novices).forEach((novice) => {
      let location = novice.location;
      const move = novice.moves[Math.max(roundNovice - 1, 0)];
      if (move) {
        location = move.start;
        if (roundNovice > 0 && move.spaces.length) {
          location = move.spaces.at(-1);
        }
        if (roundNovice > 0 && move.tokens) {
          for (const token of move.tokens) {
            tokens.push({ type: token.type, novice: novice, location: token.location });
          }
        }
      }
      const noviceEl = document.getElementById(`notr-novice-${novice.playerId}`);
      this.locationClass(noviceEl, location);
      this.playerOffset(boardEl, location);
    });

    // Move nuns
    Object.values(this.gamedatas.nuns).forEach((nun) => {
      let location = nun.location;
      const move = nun.moves[Math.max(roundNun - 1, 0)];
      if (move) {
        location = move.start;
        if (roundNun > 0 && move.spaces.length) {
          location = move.spaces.at(-1);
        }
        if (roundNun > 0 && move.tokens) {
          for (const token of move.tokens) {
            tokens.push({ type: token.type, novice: this.getNovice(token.playerId), location: token.location });
          }
        }
      }
      const nunEl = document.getElementById(`notr-nun-${nun.role}`);
      this.locationClass(nunEl, location);
      this.playerOffset(boardEl, location);
    });

    // Add tokens
    if (tokens.length) {
      for (const token of tokens) {
        if (token.type == "noise") {
          this.addNoviceNoise(token.novice, token.location);
        } else if (token.type == "vanish") {
          this.addNoviceVanish(token.novice, token.location);
        }
      }
    }
  }

  setupNotes() {
    this.bga.gameArea.getElement().insertAdjacentHTML("beforeend", `<div id="notr-notes"></div>`);
    const notesEl = document.getElementById("notr-notes");
    notesEl.addEventListener("click", (event) => {
      const tr = event.target.closest("tr.notr-line");
      if (tr && tr.dataset.round !== undefined) {
        this.replayPause();
        this.replayShow(parseInt(tr.dataset.round));
      }
    });

    Object.values(this.gamedatas.novices).forEach((novice) => {
      let tbody = "";
      if (novice.moves) {
        novice.moves.forEach((move, x) => {
          let distance = move.spaces.length;
          let end = move.start;
          if (distance) {
            end = move.spaces.at(-1);
          }
          let icon = "";
          if (end == novice.keyLocation) {
            icon = ` <span class="notr-icon notr-icon-key" title="${_("Key Location")}"></span>`;
          } else if (end == novice.wishLocation) {
            icon = ` <span class="notr-icon notr-icon-wish" title="${_("Secret Wish Location")}"></span>`;
          } else if (end == novice.startLocation) {
            icon = ` <span class="notr-icon notr-icon-start" title="${_("Start Location")}"></span>`;
          }
          const cssClass = move.caught ? "notr-caught" : "";
          const caught = move.caughtHistory ? `<span class="notr-icon notr-icon-circle-no" title="${_("Caught")}"></span>` : "";
          tbody += `<tr data-round="${x + 1}" class="notr-line ${cssClass}"><td>#${x + 1}</td><td>${end}</td><td class="rp">${_(move.actionName)} (${distance})${icon}</td><td>${caught}</td></tr>`;
        });
      }
      const style = novice.playerId == this.bga.players.getCurrentPlayerId() ? "order: -1" : "";
      notesEl.insertAdjacentHTML(
        "beforeend",
        `<div id="notr-notes-${novice.playerId}" class="notr-notes notr-player-${novice.color} notr-${novice.location}" style="${style}">
  <div class="notr-portrait"><div class="notr-wish-image notr-wish-${novice.wish}"></div></div>
  <table class="notr-notes-table">
    <thead>
        <tr><th colspan="99">
          <div class="notr-player-name">${novice.playerName}</div>
          <div class="notr-locations">
            <div title="${_("Start Location")}"><span class="notr-label notr-icon notr-icon-start"></span> ${novice.startLocation}</div>
            <div title="${_("Key Location")}"><span class="notr-label notr-icon notr-icon-key"></span> ${novice.keyLocation || "-"}</div>
            <div title="${_("Secret Wish Location")}"><span class="notr-label notr-icon notr-icon-wish"></span> ${novice.wishLocation || "-"}</div>
          </div>
        </th></tr>
    </thead>
    <tbody>${tbody}</tbody>
  </table>
</div>`,
      );
    });
  }

  setupPanels() {
    // Novices
    Object.values(this.gamedatas.novices).forEach((novice) => {
      const parentEl = this.bga.playerPanels.getElement(novice.playerId);
      const statusText = novice.caught ? _("Caught") : _("On The Run");
      const move = novice.move?.actionName ? `${_(novice.move.actionName)} (${this.noiseText(novice.move.noiseAction)} ${_("noise")})` : "-";
      let privateHtml = "";
      if (novice.playerId == this.bga.players.getCurrentPlayerId()) {
        const key = novice.hasKey ? '<span class="notr-icon notr-icon-circle-yes"></span>' : `<span class="notr-icon notr-icon-key"></span> ${novice.keyLocation}`;
        const wish = novice.hasWish ? '<span class="notr-icon notr-icon-circle-yes"></span>' : `<span class="notr-icon notr-icon-wish"></span> ${novice.wishLocation}`;
        const start = novice.win ? '<span class="notr-icon notr-icon-circle-yes"></span>' : `<span class="notr-icon notr-icon-start"></span> ${novice.startLocation}`;
        privateHtml = `<tr><th>${_("Key")}:</th><td id="notr-panel-${novice.playerId}-key">${key}</td></tr>
<tr><th>${_("Secret Wish")}:</th><td id="notr-panel-${novice.playerId}-wish">${wish}</td></tr>
<tr><th>${_("Start")}:</th><td id="notr-panel-${novice.playerId}-start">${start}</td></tr>`;
      }
      parentEl.insertAdjacentHTML(
        "beforeend",
        `<div id="notr-panel-${novice.playerId}" class="notr-panel notr-panel-novice notr-player-${novice.color}">
  <div id="notr-title-${novice.playerId}" class="notr-title ${novice.caught ? "notr-caught" : ""}">
    <div class="notr-player notr-player-${novice.color}"></div>
    <span id="notr-status-${novice.playerId}">${statusText}</span>
  </div>
  <table class="notr-info">
    <tr><th>${_("Move")}:</h><td id="notr-panel-${novice.playerId}-move" class="notr-panel-move">${move}</div></div>
    ${privateHtml}
  </table>
</div>`,
      );
    });

    // Nuns
    Object.values(this.gamedatas.nuns).forEach((nun) => {
      const parentEl = this.bga.playerPanels.getElement(nun.playerId);
      const path = nun.path ? `<span class="notr-tag notr-path-${nun.path.color}"><span class="notr-icon notr-icon-path-${nun.path.color}"></span></span> ${nun.path.origin}▸${nun.path.destination}` : "-";
      let move = nun.move?.actionName || "-";
      let noise = "-";
      if (nun.move) {
        if (nun.move.noiseTotal) {
          noise = nun.move.noiseTotal;
        } else if (nun.move.action == "walk") {
          noise = '<span class="notr-icon notr-icon-circle-yes"></span>';
        } else if (nun.move.action == "run") {
          noise = '<span class="notr-icon notr-icon-circle-no"></span>';
        }
      }
      parentEl.insertAdjacentHTML(
        "beforeend",
        `<div id="notr-panel-${nun.role}" class="notr-panel notr-panel-nun notr-player-${nun.color}">
  <div class="notr-title">
    <div class="notr-player notr-player-${nun.color}"></div>
    ${this.emoji(nun.role)}${_(nun.roleName)}
  </div>
  <table class="notr-info">
    <tr><th>${_("Path")}:</th><td id="notr-panel-${nun.role}-path">${path}</td></tr>
    <tr><th>${_("Move")}:</th><td id="notr-panel-${nun.role}-path">${move}</td></tr>
  </table>
</div>`,
      );
      if (nun.path) {
        this.bga.gameui.addTooltipHtml(`notr-panel-${nun.role}-path`, `<div class="notr-path-image notr-path-${nun.path.path}"></div>`);
      }
    });
  }

  setupNotifications() {
    this.bga.notifications.setupPromiseNotifications();
    this.bga.gameui.notifqueue.setIgnoreNotificationCheck("noviceAction", (notif) => notif.args.recap && notif.args.player_id == this.bga.players.getCurrentPlayerId());
    this.bga.gameui.notifqueue.setIgnoreNotificationCheck("noviceCaught", (notif) => notif.args.recap && notif.args.player_id == this.bga.players.getCurrentPlayerId());
    this.bga.gameui.notifqueue.setIgnoreNotificationCheck("noviceMove", (notif) => notif.args.recap && notif.args.player_id == this.bga.players.getCurrentPlayerId());
    this.bga.gameui.notifqueue.setIgnoreNotificationCheck("noviceNoise", (notif) => notif.args.recap && notif.args.player_id == this.bga.players.getCurrentPlayerId());
    this.bga.gameui.notifqueue.setIgnoreNotificationCheck("noviceRecap", (notif) => notif.args.recap && notif.args.player_id == this.bga.players.getCurrentPlayerId());
    this.bga.gameui.notifqueue.setIgnoreNotificationCheck("noviceRoll", (notif) => notif.args.recap && notif.args.player_id == this.bga.players.getCurrentPlayerId());
    this.bga.gameui.notifqueue.setIgnoreNotificationCheck("noviceVanish", (notif) => notif.args.recap && notif.args.player_id == this.bga.players.getCurrentPlayerId());
  }

  getHolderEl(location) {
    let holderEl = document.getElementById(`notr-holder-${location}`);
    if (holderEl == null) {
      const boardEl = document.getElementById("notr-board");
      boardEl.insertAdjacentHTML("beforeend", `<div id="notr-holder-${location}" class="notr-holder notr-${location}"></div>`);
      holderEl = document.getElementById(`notr-holder-${location}`);
    }
    return holderEl;
  }

  addNoviceNoise(novice, location) {
    const holderEl = this.getHolderEl(location);
    holderEl.insertAdjacentHTML("beforeend", `<div class="notr-tag notr-player-${novice.color} notr-noise notr-noise-${novice.playerId}" title="${novice.playerName}"><span class="notr-icon notr-icon-noise"></span></div>`);
  }

  addNoviceVanish(novice, location) {
    const holderEl = this.getHolderEl(location);
    holderEl.insertAdjacentHTML("beforeend", `<div class="notr-tag notr-player-${novice.color} notr-vanish notr-vanish-${novice.playerId}" title="${novice.playerName}"><span class="notr-icon notr-icon-vanish"></span></div>`);
  }

  async notif_removeTokens(args) {
    console.log("🔔 Notify removeTokens", args);
    let els = document.getElementsByClassName("notr-noise");
    while (els.length > 0) {
      els[0].remove();
    }
    els = document.getElementsByClassName("notr-vanish");
    while (els.length > 0) {
      els[0].remove();
    }
  }

  async notif_noviceAction(args) {
    console.log("🔔 Notify noviceAction", args);
    const el = document.getElementById(`notr-panel-${args.player_id}-move`);
    if (el != null) {
      el.innerText = `${_(args.actionName)} (${args.noiseText} ${_("noise")})`;
    }
  }

  async notif_noviceCaught(args) {
    console.log("🔔 Notify noviceCaught", args);
    const novice = this.getNovice(args.player_id2 || args.player_id);
    const caughtEl = document.getElementById(`notr-title-${novice.playerId}`);
    const statusEl = document.getElementById(`notr-status-${novice.playerId}`);
    novice.caught = args.caught;
    if (novice.caught) {
      novice.hasWish = false;
      caughtEl.classList.add("notr-caught");
      statusEl.innerText = _("Caught");
      const meterEl = document.getElementById("notr-meter-caught");
      meterEl.innerText = args.caughtMeter;
      this.animate(meterEl, "notr-pulse");
      this.bga.sounds.play("caught");
      this.bga.gameui.disableNextMoveSound();
      if (novice.playerId == this.bga.players.getCurrentPlayerId()) {
        const myWishEl = document.getElementById(`notr-my-wish-${novice.playerId}`);
        if (myWishEl == null) {
          const boardEl = document.getElementById("notr-board");
          this.addMyWish(boardEl, novice);
        }
      }
    } else {
      caughtEl.classList.remove("notr-caught");
      statusEl.innerText = _("On The Run");
    }
  }

  async notif_noviceKey(args) {
    console.log("🔔 Notify noviceKey", args);
    const novice = this.getNovice(args.player_id);
    novice.hasKey = args.hasKey;
    const el = document.getElementById(`notr-panel-${novice.playerId}-key`);
    if (el != null) {
      el.innerHTML = novice.hasKey ? '<span class="notr-icon notr-icon-circle-yes"></span>' : `<span class="notr-icon notr-icon-key"></span> ${novice.keyLocation}`;
      this.animate(el.querySelector(".notr-icon-circle-yes"), "notr-pulse");
    }
    if (novice.playerId == this.bga.players.getCurrentPlayerId()) {
      if (novice.hasKey) {
        this.bga.sounds.play("collect");
        this.bga.gameui.disableNextMoveSound();
      }
      const myKeyEl = document.getElementById(`notr-my-key-${novice.playerId}`);
      if (myKeyEl != null) {
        myKeyEl.remove();
      }
    }
  }

  async notif_noviceMove(args) {
    console.log("🔔 Notify noviceMove", args);
    const novice = this.getNovice(args.player_id);
    const oldLocation = novice.location;
    novice.location = args.visibleLocation || args.location;

    const noviceEl = document.getElementById("notr-novice-" + novice.playerId);
    if (noviceEl == null) {
      console.error(`#notr-novice-${novice.playerId} not found`);
      return;
    }
    this.locationClass(noviceEl, novice.location);
    const boardEl = document.getElementById("notr-board");
    this.playerOffset(boardEl, oldLocation);
    this.playerOffset(boardEl, novice.location);
  }

  async notif_noviceNoise(args) {
    console.log("🔔 Notify noviceNoise", args);
    this.bga.sounds.play("noise" + (Math.floor(Math.random() * 5) + 1));
    this.bga.gameui.disableNextMoveSound();
    const novice = this.getNovice(args.player_id);
    this.addNoviceNoise(novice, args.noiseLocation);
  }

  async notif_noviceNoiseUndo(args) {
    console.log("🔔 Notify noviceNoiseUndo", args);
    const noiseEls = document.getElementsByClassName(`notr-noise-${args.player_id}`);
    // Remove all noise
    while (noiseEls.length > 0) {
      noiseEls[0].remove();
    }
    // Add remaining noise
    const novice = this.getNovice(args.player_id);
    if (args.noiseTokens) {
      for (let location of args.noiseTokens) {
        this.addNoviceNoise(novice, location);
      }
    }
  }

  async notif_noviceRoll(args) {
    console.log("🔔 Notify noviceRoll", args);
    const el = document.getElementById(`notr-panel-${args.player_id}-noise`);
    if (el != null) {
      el.innerText = args.noiseTotal;
    }
  }

  async notif_noviceUndo(args) {
    console.log("🔔 Notify noviceUndo", args);
    const vanishEls = document.getElementsByClassName(`notr-vanish-${args.player_id}`);
    console.log("vanishEls", vanishEls.length);
    while (vanishEls.length > 0) {
      vanishEls[0].remove();
    }
    await this.notif_noviceNoiseUndo(args);
    await this.notif_noviceMove(args);
  }

  async notif_noviceVanish(args) {
    console.log("🔔 Notify noviceVanish", args);
    const novice = this.getNovice(args.player_id);
    this.addNoviceVanish(novice, args.vanishLocation);
    if (args.player_id != this.bga.players.getCurrentPlayerId()) {
      await this.notif_noviceMove({ player_id: args.player_id, location: novice.startLocation });
    }
  }

  async notif_noviceWin(args) {
    console.log("🔔 Notify noviceWin", args);
    this.bga.sounds.play("collect");
    this.bga.gameui.disableNextMoveSound();
    const novice = this.getNovice(this.bga.players.getCurrentPlayerId());
    const el = document.getElementById(`notr-panel-${novice.playerId}-start`);
    if (el != null) {
      el.innerHTML = '<span class="notr-icon notr-icon-circle-yes"></span>';
      this.animate(el.querySelector(".notr-icon-circle-yes"), "notr-pulse");
    }
  }

  async notif_noviceWish(args) {
    console.log("🔔 Notify noviceWish", args);
    const novice = this.getNovice(args.player_id);
    novice.hasWish = args.hasWish;
    const el = document.getElementById(`notr-panel-${novice.playerId}-wish`);
    if (el != null) {
      el.innerHTML = novice.hasWish ? '<span class="notr-icon notr-icon-circle-yes"></span>' : `<span class="notr-icon notr-icon-wish"></span> ${novice.wishLocation}`;
      this.animate(el.querySelector(".notr-icon-circle-yes"), "notr-pulse");
    }
    if (novice.playerId == this.bga.players.getCurrentPlayerId()) {
      if (novice.hasWish) {
        this.bga.sounds.play("collect");
        this.bga.gameui.disableNextMoveSound();
      }
      const myWishEl = document.getElementById(`notr-my-wish-${novice.playerId}`);
      if (novice.hasWish && myWishEl != null) {
        myWishEl.remove();
      } else if (!novice.hasWish && myWishEl == null) {
        const boardEl = document.getElementById("notr-board");
        this.addMyWish(boardEl, novice);
      }
    }
  }

  async notif_nunAction(args) {
    console.log("🔔 Notify nunAction", args);
    const moveEl = document.getElementById(`notr-panel-${args.role}-move`);
    if (moveEl != null) {
      moveEl.innerText = _(args.actionName);
    }
    const noiseEl = document.getElementById(`notr-panel-${args.role}-noise`);
    if (noiseEl != null) {
      noiseEl.innerHTML = args.action == "walk" ? '<span class="notr-icon notr-icon-circle-yes"></span>' : '<span class="notr-icon notr-icon-circle-no"></span>';
    }
  }

  async notif_nunMove(args) {
    console.log("🔔 Notify nunMove", args);
    const nun = this.getNun(args.role);
    const oldLocation = nun.location;
    nun.location = args.location;

    const nunEl = document.getElementById(`notr-nun-${nun.role}`);
    if (nunEl == null) {
      console.error(`#notr-nun-${nun.role} not found`);
      return;
    }
    this.locationClass(nunEl, nun.location);
    const boardEl = document.getElementById("notr-board");
    this.playerOffset(boardEl, oldLocation);
    this.playerOffset(boardEl, nun.location);
  }

  async notif_nunPath(args) {
    console.log("🔔 Notify nunPath", args);
    const nun = this.getNun(args.role);
    nun.path = args.path;

    // Board highlight
    const boardEl = document.getElementById("notr-board");
    boardEl.querySelectorAll(`.notr-path-${nun.role}`).forEach((el) => el.remove());
    let delay = 50;
    for (const space of nun.path.spaces) {
      boardEl.insertAdjacentHTML("beforeend", `<div id="notr-path-${nun.path.path}-${space}" class="notr-path notr-path-zero notr-path-${nun.role} notr-path-${nun.path.color} notr-${space}"></div>`);
      setTimeout(() => {
        document.getElementById(`notr-path-${nun.path.path}-${space}`).classList.remove("notr-path-zero");
      }, delay);
      delay += 50;
    }

    // Board player tooltip
    const tooltipHtml = `<div class="notr-path-image notr-path-${nun.path.path}"></div>`;
    this.bga.gameui.removeTooltip(`notr-nun-${nun.role}`);
    this.bga.gameui.addTooltipHtml(`notr-nun-${nun.role}`, tooltipHtml);

    // Panel
    const el = document.getElementById(`notr-panel-${nun.role}-path`);
    if (el != null) {
      el.innerHTML = `<span class="notr-tag notr-path-${nun.path.color}"><span class="notr-icon notr-icon-path-${nun.path.color}"></span></span> ${nun.path.origin}▸${nun.path.destination}`;
      this.bga.gameui.removeTooltip(el.id);
      this.bga.gameui.addTooltipHtml(el.id, tooltipHtml);
    }
  }

  async notif_nunRoll(args) {
    console.log("🔔 Notify nunRoll", args);
    const nun = this.getNun(args.role);
    nun.noiseTotal = args.noiseTotal;

    const el = document.getElementById(`notr-panel-${nun.role}-noise`);
    if (el != null) {
      el.innerText = args.noiseTotal;
    }
  }

  async notif_nunZombie(args) {
    console.log("🔔 Notify nunZombie", args);
    const nun = this.getNun(args.role);
    nun.playerId = args.player_id;
    nun.playerName = args.player_name;

    // Move panel
    const parentEl = this.bga.playerPanels.getElement(nun.playerId);
    const panelEl = document.getElementById(`notr-panel-${nun.role}`);
    parentEl.append(panelEl);

    // Update board tooltip
    const title = this.bga.gameui.format_string(_("${roleName} ${player_name}"), {
      roleName: this.emoji(nun.role) + _(nun.roleName),
      player_name: nun.playerName,
    });
    const nunEl = document.getElementById(`notr-nun-${nun.role}`);
    nunEl.title = title;
  }

  async notif_playerColors(args) {
    console.log("🔔 Notify playerColors", args);
    for (const playerId in args.colors) {
      const color = args.colors[playerId];
      this.gamedatas.players[playerId].color = color;
      const nameEl = document.querySelector(`#player_name_${playerId} a`);
      nameEl.style.color = `#${color}`;
      nameEl.style.textShadow = null;
      nameEl.style.cssText += this.bga.players.getPlayerNameTextShadowStyle(color);
    }
  }

  async notif_roles(args) {
    console.log("🔔 Notify roles", args);
    this.gamedatas.novices = args.novices;
    this.gamedatas.nuns = args.nuns;
    if (args._private) {
      this.gamedatas.novices[this.bga.players.getCurrentPlayerId()] = args._private.novice;
    }
    this.setupBoard();
    this.setupPanels();
  }

  async notif_round(args) {
    console.log("🔔 Notify round", args);
    this.gamedatas.round = args.round;
    const meterEl = document.getElementById("notr-meter-round");
    meterEl.innerText = this.gamedatas.round;
    this.animate(meterEl, "notr-pulse");
    if (args.round == args.roundMax - 1) {
      this.bga.gameArea.addLastTurnBanner();
    }
  }

  async notif_win(args) {
    console.log("🔔 Notify win", args);
    this.gamedatas.novices = args.novices;
    this.gamedatas.nuns = args.nuns;
    this.setupReplay();
    this.setupNotes();
  }

  ///////////////////////////////////////////////////
  //// Utility methods

  confirmTimer(confirmEl, seconds) {
    confirmEl.innerText = _("Confirm") + " (" + seconds + ")";
    if (seconds > 0) {
      this.confirmTimeout = setTimeout(() => {
        this.confirmTimer(confirmEl, seconds - 1);
      }, 1000);
    } else {
      confirmEl.click();
    }
  }

  confirmTimerClear() {
    clearTimeout(this.confirmTimeout);
  }

  performActionWrapper(action, args, options) {
    if (action == "actConfirm") {
      this.confirmTimerClear();
    }
    if (!args) args = {};
    args.version = this.gamedatas.version;
    return this.bga.actions.performAction(action, args, options).catch((error) => {
      if (error?.args?.checkVersion) {
        console.warn(`🆙 New version available`);
        this.bga.dialogs.multipleChoice(_("A new version of this game is now available"), [_("Reload Required")]).then((choice) => window.location.reload());
      } else {
        throw new Error(error);
      }
    });
  }

  animate(el, cssClass) {
    setTimeout(() => {
      el.addEventListener(
        "animationend",
        () => {
          el.classList.remove(cssClass);
        },
        { once: true },
      );
      el.classList.add(cssClass);
    }, 50);
  }

  addMyStart(boardEl, novice) {
    boardEl.insertAdjacentHTML("beforeend", `<div id="notr-my-start-${novice.playerId}" class="notr-my notr-player-${novice.color} notr-${novice.startLocation}" title="${_("Start Location")}"><span class="notr-icon notr-icon-start"></span></div>`);
  }

  addMyKey(boardEl, novice) {
    boardEl.insertAdjacentHTML("beforeend", `<div id="notr-my-key-${novice.playerId}" class="notr-my notr-player-${novice.color} notr-${novice.keyLocation}" title="${_("Key Location")}"><span class="notr-icon notr-icon-key"></span></div>`);
  }

  addMyWish(boardEl, novice) {
    boardEl.insertAdjacentHTML("beforeend", `<div id="notr-my-wish-${novice.playerId}" class="notr-my notr-player-${novice.color} notr-${novice.wishLocation}" title="${_("Secret Wish Location")}"><span class="notr-icon notr-icon-wish"></span></div>`);
  }

  locationClass(el, location) {
    const locationClass = `notr-${location}`;
    if (!el.classList.contains(locationClass)) {
      el.classList.remove(...this.classLocations);
      el.classList.add(locationClass);
    }
  }

  playerOffset(boardEl, location) {
    boardEl.querySelectorAll(`.notr-player.notr-${location}`).forEach((el, i) => el.classList.toggle("notr-offset", i > 0));
  }

  html_dieAnimate(face) {
    const id = "notr-die-" + crypto.randomUUID();
    this.bga.sounds.play("roll");
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el != null) {
        el.classList.add("show-" + face);
      }
    }, 50);
    return `<div id="${id}" class="notr-die notr-die-animate">${this.html_dieFace(1)}${this.html_dieFace(2)}${this.html_dieFace(3)}${this.html_dieFace(4)}${this.html_dieFace(5)}${this.html_dieFace(6)}</div>`;
  }

  html_dieSingle(face) {
    return `<div class="notr-die">${this.html_dieFace(face)}</div>`;
  }

  html_dieFace(face) {
    let html = `<div class="face face-${face}" title="${face}">`;
    for (let pip = 1; pip <= face; pip++) {
      html += `<div class="pip pip-${pip}"></div>`;
    }
    html += "</div>";
    return html;
  }

  emoji(arg) {
    switch (arg) {
      case "white":
      case "prioress":
        return "⚪";
      case "black":
      case "abbess":
        return "⚫";
    }
  }

  noiseText(noise) {
    return noise > 0 ? "+" + noise : noise;
  }

  bgaFormatText(log, args) {
    try {
      if (log != null && args && !args.processed) {
        args.processed = true;
        if (args.keyLocation) {
          args.keyLocation = `<b><span class="notr-icon notr-icon-key"></span> ${args.keyLocation}</b>`;
        }
        if (args.location) {
          args.location = `<b>${args.location}</b>`;
        }
        if (args.location1) {
          args.location1 = `<b>${args.location1}</b>`;
        }
        if (args.location2) {
          args.location2 = `<b>${args.location2}</b>`;
        }
        if (args.noiseLocation) {
          args.noiseLocation = `<b><span class="notr-icon notr-icon-noise"></span> ${args.noiseLocation}</b>`;
        }
        if (args.pathName && args.path) {
          args.pathName = `<b><span class="notr-tag notr-path-${args.path.color}"><span class="notr-icon notr-icon-path-${args.path.color}"></span></span> ${args.path.origin}▸${args.path.destination}</b>`;
          log += `<div class="notr-notify notr-path-image notr-path-${args.path.path}"></div>`;
        }
        if (args.roleName && args.role) {
          args.roleName = `${this.emoji(args.role)}${args.roleName}`;
        }
        if (args.roll) {
          args.roll = args.rollAnimate ? this.html_dieAnimate(args.roll) : this.html_dieSingle(args.roll);
        }
        if (args.startLocation) {
          args.startLocation = `<b><span class="notr-icon notr-icon-start"></span> ${args.startLocation}</b>`;
        }
        if (args.vanishLocation) {
          args.vanishLocation = `<b><span class="notr-icon notr-icon-vanish"></span> ${args.vanishLocation}</b>`;
        }
        if (args.visibleLocation) {
          args.visibleLocation = `<b><span class="notr-icon notr-icon-visible"></span> ${args.visibleLocation}</b>`;
        }
        if (args.wishLocation) {
          args.wishLocation = `<b><span class="notr-icon notr-icon-wish"></span> ${args.wishLocation}</b>`;
        }
        if (args.wishIcon) {
          log += `<div class="notr-locations">
  <div title="${_("Key Location")}">${args.keyLocation}</div>
  <div title="${_("Secret Wish Location")}">${args.wishLocation}</div>
</div>
<div class="notr-wish-icon notr-wish-${args.wishIcon}"></div>`;
        }
      }
    } catch (e) {
      console.error(log, args, "Exception thrown", e.stack);
    }
    return { log, args };
  }
}
