/* LANTERN DUEL — DOM rendering: hands, keepers, intent, log, floaters, sparks */
(function () {
  'use strict';
  var LD = window.LD = window.LD || {};
  function $(id) { return document.getElementById(id); }
  LD.$ = $;

  LD.cardHtml = function (card, opts) {
    opts = opts || {};
    var suit = LD.SUITS[card.suit];
    var badge = opts.comboName
      ? '<div class="combo-badge">' + opts.comboName + '!</div>' : '';
    return '<div class="cost">' + card.cost + '</div>' + badge +
      '<div class="suit-shape">' + suit.shape + '</div>' +
      '<div class="card-name">' + card.name + '</div>' +
      '<div class="card-text">' + card.text + '</div>' +
      '<div class="suit-tag">' + suit.name + '</div>';
  };

  function comboPartner(g, card) {
    for (var i = 0; i < g.player.hand.length; i++) {
      var other = g.player.hand[i];
      if (other.uid !== card.uid) {
        var combo = LD.comboFor(card, other);
        if (combo && LD.comboCost(card, other) <= g.player.energy + 1) return combo;
      }
    }
    return null;
  }

  LD.render = function (g) {
    var p = g.player, e = g.enemy;
    /* keepers */
    $('player-hp').textContent = p.hp;
    $('enemy-hp').textContent = e.hp;
    $('player-hp-fill').style.width = (100 * p.hp / p.maxHp) + '%';
    $('enemy-hp-fill').style.width = (100 * e.hp / e.maxHp) + '%';
    $('player-lantern').className = 'lantern' + (p.hp <= 0 ? ' out' : '');
    $('enemy-lantern').className = 'lantern' + (e.hp <= 0 ? ' out' : '');
    var ps = $('player-shield'), es = $('enemy-shield');
    ps.classList.toggle('hidden', p.shield <= 0);
    es.classList.toggle('hidden', e.shield <= 0);
    ps.innerHTML = '&#11041; SHIELD ' + p.shield;
    es.innerHTML = '&#11041; SHIELD ' + e.shield;
    var orbs = '';
    for (var i = 0; i < Math.max(3, p.energy); i++)
      orbs += '<span class="orb' + (i < p.energy ? '' : ' spent') + '"></span>';
    $('energy-orbs').innerHTML = orbs;
    $('energy-text').textContent = p.energy + ' OIL' + (p.kindle ? ' · KINDLED +' + p.kindle : '');

    /* intent */
    var intent = $('intent');
    if (e.intent && g.phase === 'playing') {
      intent.classList.remove('hidden');
      $('intent-icon').innerHTML = e.intent.icon;
      $('intent-text').textContent = e.intent.text;
      $('intent-sub').textContent = e.intent.sub;
    } else intent.classList.add('hidden');

    /* enemy hand backs */
    var backs = '';
    for (var b = 0; b < e.handCount; b++) backs += '<div class="card-back">&#10022;</div>';
    $('enemy-hand').innerHTML = backs;

    /* player hand */
    var hand = $('player-hand');
    hand.innerHTML = '';
    var selCards = g.selected.map(function (uid) { return LD.handCard(g, uid); }).filter(Boolean);
    p.hand.forEach(function (card) {
      var el = document.createElement('div');
      var partner = comboPartner(g, card);
      var isPartner = selCards.length === 1 && selCards[0].uid !== card.uid &&
        !!LD.comboFor(selCards[0], card);
      el.className = 'card suit-' + card.suit +
        (g.selected.indexOf(card.uid) >= 0 ? ' selected' : '') +
        (card.cost > p.energy ? ' unaffordable' : '') +
        (isPartner ? ' combo-partner' : '') +
        (card.fresh ? ' fresh' : '');
      el.innerHTML = LD.cardHtml(card, { comboName: partner && g.selected.length === 0 ? partner.name : null });
      el.title = card.name + ' — cost ' + card.cost + ' oil';
      el.addEventListener('click', function () { LD.onCardClick(card.uid); });
      hand.appendChild(el);
      card.fresh = false;
    });

    /* centre */
    $('turn-badge').textContent = 'TURN ' + g.turn;
    var slot = $('played-slot');
    slot.innerHTML = '';
    g.played.forEach(function (card) {
      var el = document.createElement('div');
      el.className = 'card suit-' + card.suit;
      el.innerHTML = LD.cardHtml(card, {});
      slot.appendChild(el);
    });
    $('message').textContent = g.message;

    /* side panel */
    $('deck-count').textContent = p.deck.length;
    $('discard-count').textContent = p.discard.length;
    $('combo-count').textContent = g.stats.combos;
    $('log').innerHTML = g.log.slice(-12).map(function (l) {
      return '<div class="' + l.cls + '">' + l.text + '</div>';
    }).join('');

    /* action buttons */
    var one = selCards.length === 1, two = selCards.length === 2;
    var combo = two ? LD.comboFor(selCards[0], selCards[1]) : null;
    $('play-btn').disabled = !(one && selCards[0].cost <= p.energy && !g.busy);
    $('play-btn').textContent = one ? 'PLAY ' + selCards[0].name.toUpperCase() + ' (' + selCards[0].cost + ')' : 'PLAY CARD';
    var cb = $('combo-btn');
    cb.disabled = !(combo && LD.comboCost(selCards[0], selCards[1]) <= p.energy && !g.busy);
    cb.textContent = combo ? combo.name + '! (' + LD.comboCost(selCards[0], selCards[1]) + ' OIL)'
      : (two ? 'NO COMBO — PICK PAIRED SUITS' : 'COMBO: PICK 2 SUITS');
    cb.classList.toggle('ready', !!combo && !cb.disabled);
    $('burn-btn').disabled = !(one && !g.busy);
    $('end-btn').disabled = g.busy || g.phase !== 'playing';
  };

  LD.showComboBanner = function (name) {
    var b = $('combo-banner');
    b.textContent = name + '!';
    b.classList.remove('hidden');
    setTimeout(function () { b.classList.add('hidden'); }, 1400);
  };

  LD.floatEvents = function (events) {
    var layer = $('floaters');
    (events || []).forEach(function (ev, i) {
      if (!ev.amount && !ev.blocked) return;
      var el = document.createElement('div');
      var label, cls = 'floater';
      if (ev.kind === 'dmg') label = '-' + ev.amount + (ev.blocked ? ' (' + ev.blocked + ' blocked)' : '');
      else if (ev.kind === 'heal') { label = '+' + ev.amount + ' LIGHT'; cls += ' heal'; }
      else { label = '+' + ev.amount + ' SHIELD'; cls += ' shield-f'; }
      el.className = cls; el.textContent = label;
      el.style.left = (ev.side === 'enemy' ? 96 + i * 34 : 92 + i * 34) + 'px';
      el.style.top = (ev.side === 'enemy' ? 138 : 452) + 'px';
      layer.appendChild(el);
      setTimeout(function () { el.remove(); }, 1300);
    });
  };

  LD.celebrate = function () {
    var layer = $('particles');
    for (var i = 0; i < 90; i++) {
      var s = document.createElement('div');
      s.className = 'spark';
      s.style.left = (Math.random() * 1240 + 10) + 'px';
      s.style.top = (Math.random() * 160) + 'px';
      s.style.animationDuration = (1.6 + Math.random() * 2.2) + 's';
      s.style.animationDelay = (Math.random() * 0.9) + 's';
      layer.appendChild(s);
      (function (el) { setTimeout(function () { el.remove(); }, 5200); })(s);
    }
  };

  LD.renderTitleSuits = function () {
    $('title-suits').innerHTML = ['flame', 'oil', 'wick', 'glass'].map(function (key) {
      var s = LD.SUITS[key];
      return '<div class="suit-chip suit-' + key + '">' + s.shape +
        '<div class="chip-name">' + s.name + '</div>' +
        '<div class="chip-role">' + s.role + '</div></div>';
    }).join('');
  };

  LD.showEnd = function (g) {
    var won = g.phase === 'won';
    $('end-title').textContent = won ? 'YOUR LIGHT PREVAILS!' : 'YOUR LIGHT GOES OUT';
    $('end-text').innerHTML = won
      ? "Mara's lantern gutters, sighs, and goes dark. The harbour is yours tonight, Wickkeeper — every ship home safe by your flame."
      : 'Darkness takes the harbour wall. Mara trims her wick and waits, patient as the tide. Light it again and duel once more.';
    $('end-lantern').className = 'lantern huge' + (won ? '' : ' out');
    $('end-stats').innerHTML =
      '<div class="pile"><span>' + g.turn + '</span><label>TURNS</label></div>' +
      '<div class="pile"><span>' + g.stats.damageDealt + '</span><label>DAMAGE DEALT</label></div>' +
      '<div class="pile"><span>' + g.stats.combos + '</span><label>COMBOS</label></div>' +
      '<div class="pile"><span>' + g.player.hp + '</span><label>LIGHT LEFT</label></div>';
    $('end-screen').classList.remove('hidden');
    if (won) LD.celebrate();
  };
})();
