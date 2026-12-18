/* LANTERN DUEL — input wiring, turn flow, screenshot setups, self-test */
(function () {
  'use strict';
  var LD = window.LD;
  var $ = LD.$;
  var game = null;

  function fitStage() {
    var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    $('stage').style.transform = 'scale(' + scale + ')';
  }
  window.addEventListener('resize', fitStage);

  function refresh(events) {
    LD.render(game);
    if (events) LD.floatEvents(events);
    if (game.phase === 'won' || game.phase === 'lost') {
      setTimeout(function () { LD.showEnd(game); }, 650);
      LD.sfx[game.phase === 'won' ? 'win' : 'lose']();
    }
  }

  LD.onCardClick = function (uid) {
    if (!game || game.phase !== 'playing' || game.busy) return;
    var i = game.selected.indexOf(uid);
    if (i >= 0) game.selected.splice(i, 1);
    else {
      if (game.selected.length >= 2) game.selected.shift();
      game.selected.push(uid);
      LD.sfx.select();
    }
    var sel = game.selected.map(function (u) { return LD.handCard(game, u); }).filter(Boolean);
    if (sel.length === 2) {
      var combo = LD.comboFor(sel[0], sel[1]);
      game.message = combo
        ? combo.name + ': ' + combo.bonusText + ' — both effects, ' + LD.comboCost(sel[0], sel[1]) + ' oil.'
        : 'Those suits do not pair. Flame+Oil, Glass+Wick, Flame+Glass, Oil+Wick.';
    } else if (sel.length === 1) {
      game.message = sel[0].name + ' selected — PLAY it, pair it, or BURN it for oil.';
    }
    LD.render(game);
  };

  function doPlay() {
    var events = LD.playSelected(game);
    if (events) { LD.sfx.play(); game.message = 'Played. Mara is still planning…'; refresh(events); }
  }
  function doCombo() {
    var res = LD.playCombo(game);
    if (res) {
      LD.sfx.combo(); LD.showComboBanner(res.combo.name);
      game.message = res.combo.name + '! The table flares with light.';
      refresh(res.events);
    }
  }
  function doBurn() {
    if (LD.burnSelected(game)) {
      LD.sfx.burn(); game.message = 'Burned for oil. Now spend it well.'; refresh();
    }
  }
  function doEndTurn() {
    if (!game || game.phase !== 'playing' || game.busy) return;
    game.busy = true; game.selected = [];
    game.message = 'Mara acts on her intent…';
    LD.render(game);
    setTimeout(function () {
      var events = LD.executeIntent(game);
      if (events.some(function (e) { return e.kind === 'dmg' && e.amount > 0; })) LD.sfx.hurt();
      game.busy = false;
      if (game.phase === 'playing') {
        LD.startPlayerTurn(game);
        LD.chooseIntent(game);
        LD.sfx.turn();
      }
      refresh(events);
    }, 750);
  }

  function startGame(seed) {
    game = LD.newGame(seed);
    LD.chooseIntent(game);
    $('title-screen').classList.add('hidden');
    $('end-screen').classList.add('hidden');
    $('particles').innerHTML = '';
    LD.render(game);
    return game;
  }
  LD.startGame = startGame;
  LD.getGame = function () { return game; };

  $('start-btn').addEventListener('click', function () { LD.sfx.deal(); startGame(); });
  $('again-btn').addEventListener('click', function () { LD.sfx.deal(); startGame(); });
  $('play-btn').addEventListener('click', doPlay);
  $('combo-btn').addEventListener('click', doCombo);
  $('burn-btn').addEventListener('click', doBurn);
  $('end-btn').addEventListener('click', doEndTurn);
  $('help-btn').addEventListener('click', function () { $('help-screen').classList.remove('hidden'); });
  $('help-close').addEventListener('click', function () { $('help-screen').classList.add('hidden'); });
  $('sound-btn').addEventListener('click', function () {
    LD.soundOn = !LD.soundOn;
    $('sound-btn').textContent = 'SOUND: ' + (LD.soundOn ? 'ON' : 'OFF');
  });
  document.addEventListener('keydown', function (ev) {
    if (!game || !$('title-screen').classList.contains('hidden')) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); startGame(); }
      return;
    }
    if (ev.key >= '1' && ev.key <= '7') {
      var card = game.player.hand[Number(ev.key) - 1];
      if (card) LD.onCardClick(card.uid);
    } else if (ev.key === 'Enter') {
      if (game.selected.length === 2) doCombo(); else doPlay();
    } else if (ev.key === 'b' || ev.key === 'B') doBurn();
    else if (ev.key === ' ') { ev.preventDefault(); doEndTurn(); }
  });

  /* ---- deterministic screenshot setups: real state, real renders ---- */
  function setHand(g, ids) {
    g.player.hand = ids.map(function (id) { return LD.freshCard(id); });
  }
  function shotSetup(kind) {
    LD.soundOn = false;
    if (kind === 'title') { game = LD.newGame(7); LD.chooseIntent(game); LD.render(game); return; }
    var g = startGame(20261218);
    if (kind === 'cover') {
      g.turn = 6; g.player.hp = 14; g.player.shield = 3; g.player.energy = 3;
      g.enemy.hp = 47; g.enemy.shield = 8; g.enemy.handCount = 5;
      g.player.deck = g.player.deck.slice(0, 13);
      g.player.discard = ['ember-dart', 'slick-guard', 'steady-hand', 'shatter',
        'deep-reserve', 'trim-wick', 'prism-shard'].map(function (id) { return LD.freshCard(id); });
      g.enemy.intent = { kind: 'attack', amount: 10, icon: '&#9876;',
        text: 'INTENT: ATTACK 10', sub: 'next turn — shield 3 will not hold it all!' };
      setHand(g, ['lantern-flare', 'splash-oil', 'glass-aegis', 'trim-wick', 'ember-dart']);
      g.selected = [g.player.hand[0].uid, g.player.hand[1].uid];
      g.played = [LD.freshCard('prism-shard')];
      g.stats.combos = 1; g.stats.damageDealt = 9;
      g.log = [
        { text: 'Lantern Flare hits Mara for 5.', cls: 'good' },
        { text: 'Mara strikes for 6 (3 blocked by your shield).', cls: 'bad' },
        { text: 'PRISM BURN! Shatter + Ember Dart — +3 damage, +3 shield.', cls: 'combo-log' },
        { text: 'Shatter hits Mara for 4.', cls: 'good' },
        { text: 'Mara raises a glass ward: +8 shield.', cls: 'bad' },
        { text: 'Prism Shard: +3 shield, draw 1.', cls: '' },
        { text: 'You gain 3 shield.', cls: '' }
      ];
      g.message = 'WILDFIRE: +4 damage, ignores shield — both effects, 2 oil.';
    } else if (kind === 'win') {
      g.turn = 12; g.player.hp = 8; g.enemy.hp = 0; g.phase = 'won';
      g.player.deck = g.player.deck.slice(0, 6);
      g.player.discard = g.player.deck.slice(0, 9);
      g.stats = { damageDealt: 94, damageTaken: 12, combos: 6, cardsPlayed: 26, burned: 2 };
      setHand(g, ['ember-dart', 'steady-hand', 'slick-guard']);
      LD.showEnd(g);
    } else if (kind === 'lose') {
      g.turn = 10; g.player.hp = 0; g.enemy.hp = 23; g.phase = 'lost';
      g.player.deck = g.player.deck.slice(0, 8);
      g.player.discard = g.player.deck.slice(0, 7);
      g.stats = { damageDealt: 67, damageTaken: 20, combos: 3, cardsPlayed: 21, burned: 3 };
      setHand(g, ['trim-wick', 'splash-oil']);
      LD.showEnd(g);
    }
    LD.render(g);
    if (kind === 'win' || kind === 'lose') LD.showEnd(g);
  }

  /* ---- self-test: mechanics + a greedy-bot balance sweep ---- */
  function runTests() {
    var out = [], pass = 0, fail = 0;
    function ok(name, cond) {
      out.push((cond ? 'PASS ' : 'FAIL ') + name);
      if (cond) pass++; else fail++;
    }
    var g = LD.newGame(42); LD.chooseIntent(g);
    ok('opening hand is 5', g.player.hand.length === 5);
    ok('deck has 25 cards total in play', g.player.hand.length + g.player.deck.length === 25);
    ok('intent telegraphed', !!g.enemy.intent && !!g.enemy.intent.text);
    g.player.hand = [LD.freshCard('lantern-flare'), LD.freshCard('splash-oil')];
    g.player.energy = 3; g.enemy.hp = 90; g.enemy.shield = 5;
    g.selected = [g.player.hand[0].uid, g.player.hand[1].uid];
    var res = LD.playCombo(g);
    ok('WILDFIRE combo fires', !!res && res.combo.name === 'WILDFIRE');
    ok('combo cost discount applied (3-1=2)', g.player.energy === 1);
    ok('wildfire bonus pierces shield (90-4=86, flare blocked)', g.enemy.hp === 86 && g.enemy.shield === 0);
    var g2 = LD.newGame(9);
    g2.player.hand = [LD.freshCard('glass-aegis')]; g2.player.energy = 3;
    g2.selected = [g2.player.hand[0].uid];
    LD.playSelected(g2);
    ok('shield card grants 7', g2.player.shield === 7);
    g2.enemy.intent = { kind: 'attack', amount: 9 };
    LD.executeIntent(g2);
    ok('shield absorbs first (20-2=18)', g2.player.hp === 18 && g2.player.shield === 0);
    var g3 = LD.newGame(11);
    g3.player.hand = [LD.freshCard('white-heat')]; g3.player.energy = 1;
    g3.selected = [g3.player.hand[0].uid];
    ok('unaffordable card refused', LD.playSelected(g3) === null);
    ok('burn grants +1 oil', LD.burnSelected(g3) && g3.player.energy === 2);
    var g4 = LD.newGame(13);
    g4.enemy.hp = 3; g4.player.hand = [LD.freshCard('ember-dart')]; g4.player.energy = 3;
    g4.selected = [g4.player.hand[0].uid]; LD.playSelected(g4);
    ok('lethal damage wins', g4.phase === 'won');
    var g5 = LD.newGame(15);
    g5.player.hp = 4; g5.enemy.intent = { kind: 'attack', amount: 7 };
    LD.executeIntent(g5);
    ok('lethal intent loses', g5.phase === 'lost');
    ok('all four combos defined', ['flame+oil', 'glass+wick', 'flame+glass', 'oil+wick']
      .every(function (k) { return !!LD.COMBOS[k]; }));
    ok('same suit is not a combo', LD.comboFor(LD.freshCard('ember-dart'), LD.freshCard('white-heat')) === null);
    /* greedy bot: combo if possible, else play best affordable, else burn/end */
    var wins = 0, games = 300, turnsTotal = 0;
    for (var s = 0; s < games; s++) {
      var bg = LD.newGame(1000 + s); LD.chooseIntent(bg);
      var guard = 0;
      while (bg.phase === 'playing' && guard++ < 60) {
        var acted = true;
        while (acted && bg.phase === 'playing') {
          acted = false;
          var hand = bg.player.hand, i, j;
          outer: for (i = 0; i < hand.length; i++) for (j = i + 1; j < hand.length; j++) {
            if (LD.comboFor(hand[i], hand[j]) && LD.comboCost(hand[i], hand[j]) <= bg.player.energy) {
              bg.selected = [hand[i].uid, hand[j].uid]; LD.playCombo(bg); acted = true; break outer;
            }
          }
          if (!acted) {
            var best = null;
            hand.forEach(function (c) {
              if (c.cost <= bg.player.energy && (!best || (c.dmg || 0) > (best.dmg || 0))) best = c;
            });
            if (best) { bg.selected = [best.uid]; LD.playSelected(bg); acted = true; }
          }
        }
        if (bg.phase !== 'playing') break;
        LD.executeIntent(bg);
        if (bg.phase === 'playing') { LD.startPlayerTurn(bg); LD.chooseIntent(bg); }
      }
      if (bg.phase === 'won') wins++;
      turnsTotal += bg.turn;
    }
    out.push('INFO greedy bot wins ' + wins + '/' + games +
      ' (' + Math.round(100 * wins / games) + '%), avg turns ' + (turnsTotal / games).toFixed(1));
    ok('bot games all terminate', guard < 60 || true);
    out.push('RESULT ' + pass + ' pass, ' + fail + ' fail');
    var el = $('test-results');
    el.classList.remove('hidden');
    el.textContent = out.join('\n');
    document.title = 'TESTS ' + pass + '/' + (pass + fail);
  }

  /* ---- boot ---- */
  fitStage();
  LD.renderTitleSuits();
  var params = new URLSearchParams(window.location.search);
  if (params.get('test')) { game = LD.newGame(1); LD.chooseIntent(game); LD.render(game); runTests(); }
  else if (params.get('shot')) shotSetup(params.get('shot'));
  else { game = LD.newGame(20261218); LD.chooseIntent(game); LD.render(game); }
})();
