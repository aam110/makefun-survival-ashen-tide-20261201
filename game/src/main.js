/* main.js — ASHEN TIDE boot: canvas setup, ?shot= staging, the live loop,
   keyboard + mouse input, the error trap, and the ?test= self-test hook. */

'use strict';

(function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const errDiv = document.getElementById('err');
  const stateDiv = document.getElementById('state');

  /* Any uncaught error is written where the test harness can read it. */
  window.addEventListener('error', function (ev) {
    errDiv.textContent = 'ERR: ' + ev.message;
    document.title = 'ERR: ' + ev.message;
  });

  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
  const testMode = params.get('test') === '1';

  if (testMode) {
    /* Scripted play session: no rendering needed, just the report. */
    const report = selfTest();
    stateDiv.textContent = JSON.stringify(report);
    document.title = report.errors.length === 0 ? 'TEST-OK' : 'TEST-FAIL';
    return;
  }

  let state;
  let tick = 0;
  if (shotParam !== null) {
    /* Staged frame: fixed state, one synchronous render, no loop. */
    const n = parseInt(shotParam, 10);
    state = stageShot(isNaN(n) ? 0 : n);
    tick = 42 + n * 17;
    renderGame(ctx, state, tick);
    document.title = 'SHOT-OK-' + n;
    return;
  }

  /* Live game. */
  state = newGame(20261201);
  state.player.torch = false;

  window.addEventListener('keydown', function (ev) {
    if (ev.repeat) return;
    state.keys[ev.code] = true;
    if (ev.code === 'KeyE') {
      gather(state);
      if (state.world.fire.lit === false && dist(state.player.x, state.player.y, state.world.fire.x, state.world.fire.y) < 90 && state.inventory.wood > 0) {
        state.inventory.wood -= 1;
        state.world.fire.lit = true;
        state.world.fire.fuel = 60;
        state.log.push('You feed the fire — the flame catches, the wolves back off.');
      }
    }
    if (ev.code === 'KeyQ') state.craftOpen = !state.craftOpen;
    if (ev.code === 'KeyF') eat(state);
    if (ev.code === 'KeyT') state.player.torch = !state.player.torch;
    if (state.craftOpen && ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(ev.code) >= 0) {
      craft(state, ev.code.replace('Digit', ''));
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(ev.code) >= 0) ev.preventDefault();
  });
  window.addEventListener('keyup', function (ev) {
    state.keys[ev.code] = false;
  });

  canvas.addEventListener('click', function (ev) {
    const rect = canvas.getBoundingClientRect();
    const mx = (ev.clientX - rect.left) * (canvas.width / rect.width);
    if (mx > HUD_X) return; /* clicks on the HUD do nothing in the world */
    const wx = state.cam.x + mx / SCALE;
    state.player.x = clamp(wx, 40, WORLD_W - 40);
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick += 1;
    update(state, dt);
    renderGame(ctx, state, tick);
    if (state.over) {
      ctx.fillStyle = 'rgba(10,8,6,0.85)';
      ctx.fillRect(120, 260, 640, 160);
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 2;
      ctx.strokeRect(120.5, 260.5, 640, 160);
      ctx.fillStyle = state.over === 'won' ? '#ffd23e' : '#ff5a3a';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText(state.over === 'won' ? 'YOU SURVIVED — 7 DAYS' : 'THE ISLE CLAIMS YOU', 150, 320);
      ctx.fillStyle = '#ffe9b0';
      ctx.font = '15px Georgia, serif';
      ctx.fillText(state.log[state.log.length - 1] || '', 150, 356);
      ctx.fillText('Press R to play again.', 150, 384);
      return;
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('keydown', function (ev) {
    if (ev.code === 'KeyR' && state.over) {
      state = newGame(20261201);
      last = performance.now();
      requestAnimationFrame(frame);
    }
  });
  requestAnimationFrame(frame);
})();
