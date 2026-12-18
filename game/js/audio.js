/* LANTERN DUEL — tiny WebAudio synth: flips, snaps, combo flare, win/lose chimes */
(function () {
  'use strict';
  var LD = window.LD = window.LD || {};
  var ctx = null;
  LD.soundOn = true;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!LD.soundOn || !ensure()) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gn.gain.setValueAtTime(vol || 0.12, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  LD.sfx = {
    deal:   function () { tone(520, 0.06, 'triangle', 0.05, 0, 760); tone(620, 0.06, 'triangle', 0.05, 0.07, 880); },
    select: function () { tone(660, 0.07, 'triangle', 0.06); },
    play:   function () { tone(320, 0.12, 'triangle', 0.14, 0, 180); tone(880, 0.08, 'sine', 0.07, 0.03); },
    combo:  function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.13, i * 0.07); }); },
    hurt:   function () { tone(160, 0.25, 'sawtooth', 0.10, 0, 90); },
    shield: function () { tone(980, 0.18, 'sine', 0.09, 0, 1240); },
    heal:   function () { tone(587, 0.2, 'sine', 0.09); tone(880, 0.26, 'sine', 0.09, 0.1); },
    burn:   function () { tone(220, 0.3, 'sawtooth', 0.06, 0, 60); },
    turn:   function () { tone(440, 0.1, 'triangle', 0.07); tone(554, 0.12, 'triangle', 0.06, 0.08); },
    win:    function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.4, 'triangle', 0.14, i * 0.13); }); },
    lose:   function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.42, 'sine', 0.12, i * 0.17); }); }
  };
})();
