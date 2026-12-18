/* LANTERN DUEL — game state and rules: turns, damage, shield, combos, burn */
(function () {
  'use strict';
  var LD = window.LD = window.LD || {};

  LD.newGame = function (seed) {
    var rng = LD.makeRng(seed || (Date.now() % 2147483647));
    var g = {
      rng: rng, phase: 'playing', turn: 1, busy: false,
      player: { hp: 20, maxHp: 20, shield: 0, energy: 3, kindle: 0,
                hand: [], deck: LD.buildDeck(rng), discard: [] },
      enemy: { hp: 90, maxHp: 90, shield: 0, handCount: 5, intent: null, charge: 0 },
      selected: [], played: [], log: [], message: 'Your move, Wickkeeper.',
      stats: { damageDealt: 0, damageTaken: 0, combos: 0, cardsPlayed: 0, burned: 0 }
    };
    LD.drawCards(g, 5);
    LD.pushLog(g, 'The duel begins. Mara watches your flame.', '');
    return g;
  };

  LD.pushLog = function (g, text, cls) {
    g.log.push({ text: text, cls: cls || '' });
    if (g.log.length > 40) g.log.shift();
  };

  LD.drawCards = function (g, n) {
    var p = g.player, drawn = 0;
    for (var i = 0; i < n; i++) {
      if (p.deck.length === 0) {
        if (p.discard.length === 0) break;
        p.deck = p.discard; p.discard = [];
        for (var j = p.deck.length - 1; j > 0; j--) {
          var r = Math.floor(g.rng() * (j + 1));
          var t = p.deck[j]; p.deck[j] = p.deck[r]; p.deck[r] = t;
        }
        LD.pushLog(g, 'Spent cards reshuffled into the deck.', '');
      }
      if (p.hand.length >= 7) break;
      var c = p.deck.pop(); c.fresh = true;
      p.hand.push(c); drawn++;
    }
    return drawn;
  };

  /* Damage respects shield unless pierce; returns {hpLost, blocked}. */
  LD.dealDamage = function (g, target, amount, pierce) {
    var blocked = 0;
    if (!pierce && target.shield > 0) {
      blocked = Math.min(target.shield, amount);
      target.shield -= blocked; amount -= blocked;
    }
    target.hp = Math.max(0, target.hp - amount);
    return { hpLost: amount, blocked: blocked };
  };

  /* Apply one card's (or a combo bonus's) effects for the player. Returns event list for floaters. */
  LD.applyEffects = function (g, fx, sourceName) {
    var p = g.player, e = g.enemy, events = [];
    if (fx.dmg) {
      var dmg = fx.dmg;
      if (fx.suit === 'flame' && p.kindle > 0) {
        dmg += p.kindle;
        LD.pushLog(g, 'Kindled oil flares: +' + p.kindle + ' damage!', 'combo-log');
        p.kindle = 0;
      }
      var res = LD.dealDamage(g, e, dmg, !!fx.pierce);
      g.stats.damageDealt += res.hpLost;
      events.push({ side: 'enemy', kind: 'dmg', amount: res.hpLost, blocked: res.blocked });
      LD.pushLog(g, sourceName + ' hits Mara for ' + res.hpLost +
        (res.blocked ? ' (' + res.blocked + ' blocked)' : '') + '.', 'good');
    }
    if (fx.shield) { p.shield += fx.shield;
      events.push({ side: 'player', kind: 'shield', amount: fx.shield });
      LD.pushLog(g, 'You gain ' + fx.shield + ' shield.', ''); }
    if (fx.heal) { var healed = Math.min(p.maxHp - p.hp, fx.heal); p.hp += healed;
      events.push({ side: 'player', kind: 'heal', amount: healed });
      LD.pushLog(g, 'Your light steadies: +' + healed + '.', 'good'); }
    if (fx.energy) { p.energy += fx.energy;
      LD.pushLog(g, 'You draw on reserves: +' + fx.energy + ' oil.', ''); }
    if (fx.kindle) { p.kindle += fx.kindle;
      LD.pushLog(g, 'Oil splashes the wick: next Flame +' + fx.kindle + '.', ''); }
    if (fx.draw) { var d = LD.drawCards(g, fx.draw);
      LD.pushLog(g, 'You draw ' + d + ' card' + (d === 1 ? '' : 's') + '.', ''); }
    return events;
  };

  function takeFromHand(g, uid) {
    var p = g.player;
    for (var i = 0; i < p.hand.length; i++)
      if (p.hand[i].uid === uid) return p.hand.splice(i, 1)[0];
    return null;
  }
  LD.handCard = function (g, uid) {
    for (var i = 0; i < g.player.hand.length; i++)
      if (g.player.hand[i].uid === uid) return g.player.hand[i];
    return null;
  };

  LD.playSelected = function (g) {
    if (g.phase !== 'playing' || g.busy || g.selected.length !== 1) return null;
    var card = LD.handCard(g, g.selected[0]);
    if (!card || card.cost > g.player.energy) return null;
    g.player.energy -= card.cost;
    takeFromHand(g, card.uid);
    g.player.discard.push(card);
    g.selected = []; g.played = [card]; g.stats.cardsPlayed++;
    var events = LD.applyEffects(g, card, card.name);
    LD.checkEnd(g);
    return events;
  };

  LD.comboCost = function (a, b) { return Math.max(1, a.cost + b.cost - 1); };

  LD.playCombo = function (g) {
    if (g.phase !== 'playing' || g.busy || g.selected.length !== 2) return null;
    var a = LD.handCard(g, g.selected[0]), b = LD.handCard(g, g.selected[1]);
    var combo = LD.comboFor(a, b);
    if (!combo) return null;
    var cost = LD.comboCost(a, b);
    if (cost > g.player.energy) return null;
    g.player.energy -= cost;
    takeFromHand(g, a.uid); takeFromHand(g, b.uid);
    g.player.discard.push(a, b);
    g.selected = []; g.played = [a, b];
    g.stats.cardsPlayed += 2; g.stats.combos++;
    LD.pushLog(g, combo.name + '! ' + a.name + ' + ' + b.name + ' — ' + combo.bonusText + '.', 'combo-log');
    var events = LD.applyEffects(g, a, a.name)
      .concat(LD.applyEffects(g, b, b.name))
      .concat(LD.applyEffects(g, combo.bonus, combo.name));
    LD.checkEnd(g);
    return { events: events, combo: combo };
  };

  /* Burn a selected card for +1 oil: sacrifice a future combo for a play now. */
  LD.burnSelected = function (g) {
    if (g.phase !== 'playing' || g.busy || g.selected.length !== 1) return false;
    var card = takeFromHand(g, g.selected[0]);
    if (!card) return false;
    g.player.discard.push(card);
    g.player.energy += 1; g.selected = []; g.stats.burned++;
    LD.pushLog(g, 'You burn ' + card.name + ' for +1 oil.', 'bad');
    return true;
  };

  LD.checkEnd = function (g) {
    if (g.enemy.hp <= 0 && g.phase === 'playing') {
      g.phase = 'won';
      LD.pushLog(g, "Mara's lantern gutters and goes dark.", 'combo-log');
    } else if (g.player.hp <= 0 && g.phase === 'playing') {
      g.phase = 'lost';
      LD.pushLog(g, 'Your light goes out on the harbour wall.', 'bad');
    }
    return g.phase;
  };

  /* Start of the player's turn: shield fades, oil refills, draw two.
     No refill to five — hoarding a combo pair costs tempo, and burning a
     card for oil is a real sacrifice when cards arrive two at a time. */
  LD.startPlayerTurn = function (g) {
    g.turn++;
    g.player.shield = 0;
    g.player.energy = 3;
    g.played = [];
    LD.drawCards(g, 2);
    g.message = 'Turn ' + g.turn + ' — read her intent, then strike.';
  };
})();
