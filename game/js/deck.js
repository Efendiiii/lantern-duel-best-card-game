/* LANTERN DUEL — suits, card definitions, deck building (seeded shuffle) */
(function () {
  'use strict';
  var LD = window.LD = window.LD || {};

  /* Each suit has its own colour AND silhouette: triangle, drop, spiral, diamond. */
  LD.SUITS = {
    flame: { name: 'FLAME', role: 'strike hard', color: '#ff8c42',
      shape: '<svg viewBox="0 0 100 100"><path d="M50 4 L92 88 L8 88 Z" fill="#ff7a26" stroke="#8a2d00" stroke-width="5" stroke-linejoin="round"/><path d="M50 38 L72 82 L28 82 Z" fill="#ffd166"/></svg>' },
    oil: { name: 'OIL', role: 'fuel & kindle', color: '#2f9be8',
      shape: '<svg viewBox="0 0 100 100"><path d="M50 4 C50 4 16 46 16 66 A34 30 0 0 0 84 66 C84 46 50 4 50 4 Z" fill="#2f9be8" stroke="#0d4a7a" stroke-width="5"/><ellipse cx="38" cy="64" rx="9" ry="14" fill="#bdefff" opacity=".85"/></svg>' },
    wick: { name: 'WICK', role: 'heal & draw', color: '#62b04e',
      shape: '<svg viewBox="0 0 100 100"><path d="M50 6 C78 26 22 40 50 58 C72 72 34 84 50 96" fill="none" stroke="#3d7a2a" stroke-width="10" stroke-linecap="round"/><path d="M50 6 C78 26 22 40 50 58 C72 72 34 84 50 96" fill="none" stroke="#a8dd8a" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9"/></svg>' },
    glass: { name: 'GLASS', role: 'shield & reflect', color: '#8a5fd6',
      shape: '<svg viewBox="0 0 100 100"><path d="M50 4 L90 50 L50 96 L10 50 Z" fill="#a87fe0" stroke="#45247a" stroke-width="5" stroke-linejoin="round"/><path d="M50 4 L90 50 L50 50 Z" fill="#e2d2ff"/><path d="M50 50 L10 50 L50 96 Z" fill="#7a4fc4"/></svg>' }
  };

  /* effect fields: dmg, shield, heal, draw, energy, kindle (next Flame +n), pierce (ignore shield) */
  LD.CARD_TYPES = [
    { id: 'ember-dart',    suit: 'flame', name: 'Ember Dart',    cost: 1, dmg: 3, copies: 3,
      text: 'Deal <b>3</b> damage.' },
    { id: 'lantern-flare', suit: 'flame', name: 'Lantern Flare', cost: 2, dmg: 5, copies: 2,
      text: 'Deal <b>5</b> damage.' },
    { id: 'white-heat',    suit: 'flame', name: 'White Heat',    cost: 3, dmg: 8, copies: 1,
      text: 'Deal <b>8</b> damage.' },
    { id: 'splash-oil',    suit: 'oil',   name: 'Splash of Oil', cost: 1, kindle: 3, copies: 3,
      text: '<b>Kindle:</b> your next Flame +<b>3</b>.' },
    { id: 'deep-reserve',  suit: 'oil',   name: 'Deep Reserve',  cost: 1, energy: 2, copies: 2,
      text: 'Gain <b>2</b> oil.' },
    { id: 'slick-guard',   suit: 'oil',   name: 'Slick Guard',   cost: 1, shield: 4, copies: 2,
      text: 'Gain <b>4</b> shield.' },
    { id: 'trim-wick',     suit: 'wick',  name: 'Trim the Wick', cost: 1, heal: 3, copies: 2,
      text: 'Restore <b>3</b> light.' },
    { id: 'long-wick',     suit: 'wick',  name: 'Long Wick',     cost: 2, heal: 4, draw: 1, copies: 2,
      text: 'Restore <b>4</b>, draw <b>1</b>.' },
    { id: 'steady-hand',   suit: 'wick',  name: 'Steady Hand',   cost: 1, draw: 2, copies: 2,
      text: 'Draw <b>2</b> cards.' },
    { id: 'glass-aegis',   suit: 'glass', name: 'Glass Aegis',   cost: 2, shield: 7, copies: 2,
      text: 'Gain <b>7</b> shield.' },
    { id: 'prism-shard',   suit: 'glass', name: 'Prism Shard',   cost: 1, shield: 3, draw: 1, copies: 2,
      text: '<b>3</b> shield, draw <b>1</b>.' },
    { id: 'shatter',       suit: 'glass', name: 'Shatter',       cost: 2, dmg: 4, shield: 2, copies: 2,
      text: 'Deal <b>4</b>, gain <b>2</b> shield.' }
  ];

  /* Paired suits: play both cards for total cost -1, both effects, plus the bonus. */
  LD.COMBOS = {
    'flame+oil':   { name: 'WILDFIRE',   bonusText: '+4 damage, ignores shield',
                     bonus: { dmg: 4, pierce: true } },
    'glass+wick':  { name: 'LAMPGLASS',  bonusText: '+4 shield, restore 3, draw 1',
                     bonus: { shield: 4, heal: 3, draw: 1 } },
    'flame+glass': { name: 'PRISM BURN', bonusText: '+3 damage, +3 shield',
                     bonus: { dmg: 3, shield: 3 } },
    'oil+wick':    { name: 'SLOW BURN',  bonusText: 'restore 4, +2 oil, draw 2',
                     bonus: { heal: 4, energy: 2, draw: 2 } }
  };
  LD.comboFor = function (a, b) {
    if (!a || !b || a.suit === b.suit) return null;
    return LD.COMBOS[[a.suit, b.suit].sort().join('+')] || null;
  };

  /* Deterministic RNG so screenshot/test setups are reproducible. */
  LD.makeRng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  var uid = 0;
  LD.buildDeck = function (rng) {
    var deck = [];
    LD.CARD_TYPES.forEach(function (t) {
      for (var i = 0; i < t.copies; i++) {
        var c = { uid: ++uid, fresh: false };
        for (var k in t) c[k] = t[k];
        deck.push(c);
      }
    });
    for (var j = deck.length - 1; j > 0; j--) {
      var r = Math.floor(rng() * (j + 1));
      var tmp = deck[j]; deck[j] = deck[r]; deck[r] = tmp;
    }
    return deck;
  };
  LD.cardById = function (id) {
    for (var i = 0; i < LD.CARD_TYPES.length; i++)
      if (LD.CARD_TYPES[i].id === id) return LD.CARD_TYPES[i];
    return null;
  };
  LD.freshCard = function (id) {
    var t = LD.cardById(id), c = { uid: ++uid, fresh: false };
    for (var k in t) c[k] = t[k];
    return c;
  };
})();
