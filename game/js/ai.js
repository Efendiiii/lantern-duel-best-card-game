/* LANTERN DUEL — Mara the Dusk Keeper: telegraphed intent, then she acts on it */
(function () {
  'use strict';
  var LD = window.LD = window.LD || {};

  /* Intent is chosen at the start of the player's turn and shown openly,
     so every hand is a decision: race, shield, heal, or burn for oil. */
  LD.chooseIntent = function (g) {
    var e = g.enemy, r = g.rng();
    var scale = Math.floor(g.turn / 2);
    var intent;
    if (e.hp <= 16 && r < 0.34) {
      intent = { kind: 'heal', amount: 6, icon: '&#10084;',
        text: 'INTENT: REKINDLE +6', sub: 'she will heal — race her down!' };
    } else if (r < 0.60) {
      var atk = 7 + Math.floor(g.rng() * 3) + scale + e.charge;
      intent = { kind: 'attack', amount: atk, icon: '&#9876;',
        text: 'INTENT: ATTACK ' + atk,
        sub: e.charge ? 'charged blow — shield up!' : 'next turn — counter it!' };
    } else if (r < 0.74) {
      intent = { kind: 'shield', amount: 8, icon: '&#11041;',
        text: 'INTENT: GLASS WARD 8', sub: 'she will shield — strike now or build up' };
    } else if (r < 0.94) {
      var big = 11 + scale + e.charge;
      intent = { kind: 'attack', amount: big, icon: '&#128293;',
        text: 'INTENT: HEAVY ATTACK ' + big, sub: 'a big swing — shield or burn a card for oil!' };
    } else {
      intent = { kind: 'charge', amount: 3, icon: '&#9889;',
        text: 'INTENT: CHARGING +3', sub: 'free turn now, harder hit next' };
    }
    e.intent = intent;
    return intent;
  };

  /* Execute the telegraphed intent at end of the player's turn. */
  LD.executeIntent = function (g) {
    var e = g.enemy, p = g.player, intent = e.intent, events = [];
    if (!intent) return events;
    e.handCount = 4 + Math.floor(g.rng() * 3);
    if (intent.kind === 'attack') {
      var res = LD.dealDamage(g, p, intent.amount, false);
      g.stats.damageTaken += res.hpLost;
      events.push({ side: 'player', kind: 'dmg', amount: res.hpLost, blocked: res.blocked });
      LD.pushLog(g, 'Mara strikes for ' + res.hpLost +
        (res.blocked ? ' (' + res.blocked + ' blocked by your shield)' : '') + '.', 'bad');
      e.charge = 0;
    } else if (intent.kind === 'shield') {
      e.shield += intent.amount;
      events.push({ side: 'enemy', kind: 'shield', amount: intent.amount });
      LD.pushLog(g, 'Mara raises a glass ward: +' + intent.amount + ' shield.', 'bad');
    } else if (intent.kind === 'heal') {
      var healed = Math.min(e.maxHp - e.hp, intent.amount);
      e.hp += healed;
      events.push({ side: 'enemy', kind: 'heal', amount: healed });
      LD.pushLog(g, 'Mara rekindles her wick: +' + healed + ' light.', 'bad');
    } else if (intent.kind === 'charge') {
      e.charge += intent.amount;
      LD.pushLog(g, 'Mara banks her flame: next attack +' + e.charge + '.', 'bad');
    }
    e.intent = null;
    LD.checkEnd(g);
    return events;
  };
})();
