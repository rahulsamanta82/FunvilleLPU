(function () {
  "use strict";

  var container = document.getElementById("gameContainer");
  var world = document.getElementById("world");
  var farLayer = document.getElementById("farLayer");
  var hero = document.getElementById("hero");
  var chronometer = document.getElementById("chronometer");
  var highestScore = document.getElementById("highestScore");
  var startScreen = document.getElementById("startScreen");
  var overScreen = document.getElementById("overScreen");
  var winScreen = document.getElementById("winScreen");
  var finalTime = document.getElementById("finalTime");
  var bestTime = document.getElementById("bestTime");

  var RUN_SPEED = 330;
  var MAX_OFFSET = 10000;
  var WIN_OFFSET = 9580;
  var BEST_KEY = "funville_shadow_run_best";

  var state = {
    started: false,
    ended: false,
    offset: 0,
    boost: 0,
    elapsed: 0,
    startTime: 0,
    jumping: false,
    best: readBest(),
    keys: { left: false, right: false }
  };

  function readBest() {
    try {
      var value = Number(localStorage.getItem(BEST_KEY));
      return value > 0 ? value : 0;
    } catch (error) {
      return 0;
    }
  }

  function writeBest(value) {
    try { localStorage.setItem(BEST_KEY, String(value)); } catch (error) { /* ignored */ }
  }

  function formatTime(ms) {
    if (!ms || ms <= 0) return "--:--";
    var total = Math.floor(ms / 1000);
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  }

  function renderBest() {
    highestScore.textContent = formatTime(state.best);
    bestTime.textContent = formatTime(state.best);
  }

  function renderWorld() {
    world.style.transform = "translate3d(" + -state.offset + "px,0,0)";
    farLayer.style.transform = "translate3d(" + -state.offset * 0.45 + "px,0,0)";
  }

  function setRunningVisual(isRunning) {
    if (isRunning && !state.jumping) hero.classList.add("running");
    else hero.classList.remove("running");
  }

  function startGame() {
    if (state.started && !state.ended) return;
    if (state.ended) resetGame();
    state.started = true;
    state.startTime = Date.now() - state.elapsed;
    startScreen.classList.add("hidden");
  }

  function jump() {
    if (!state.started || state.ended || state.jumping) return;
    state.jumping = true;
    hero.classList.remove("running");
    hero.classList.add("jump");
    window.setTimeout(function () {
      hero.classList.remove("jump");
      state.jumping = false;
      setRunningVisual(state.keys.left || state.keys.right);
    }, 600);
  }

  function endGame(won) {
    if (state.ended) return;
    state.ended = true;
    state.keys.left = false;
    state.keys.right = false;
    state.boost = 0;
    setRunningVisual(false);
    hero.classList.remove("jump");
    state.jumping = false;

    if (won) {
      if (state.best === 0 || state.elapsed < state.best) {
        state.best = state.elapsed;
        writeBest(state.best);
      }
      finalTime.textContent = formatTime(state.elapsed);
      renderBest();
      winScreen.classList.remove("hidden");
    } else {
      overScreen.classList.remove("hidden");
    }
  }

  function resetGame() {
    state.started = false;
    state.ended = false;
    state.offset = 0;
    state.boost = 0;
    state.elapsed = 0;
    state.jumping = false;
    state.keys.left = false;
    state.keys.right = false;
    hero.classList.remove("running", "jump");
    overScreen.classList.add("hidden");
    winScreen.classList.add("hidden");
    chronometer.textContent = "00:00";
    renderWorld();
  }

  function hitTest() {
    var heroRect = hero.getBoundingClientRect();
    var h = {
      left: heroRect.left + 8,
      right: heroRect.right - 8,
      top: heroRect.top + 5,
      bottom: heroRect.bottom - 2
    };

    var obstacles = world.querySelectorAll(".obstacle, .bush");
    for (var i = 0; i < obstacles.length; i++) {
      var rect = obstacles[i].getBoundingClientRect();
      if (rect.right < 0 || rect.left > window.innerWidth) continue;
      if (
        h.right > rect.left && h.left < rect.right &&
        h.bottom > rect.top && h.top < rect.bottom
      ) {
        endGame(false);
        return;
      }
    }
  }

  var previous = performance.now();
  function frame(now) {
    var dt = Math.min((now - previous) / 1000, 0.05);
    previous = now;

    if (state.started && !state.ended) {
      var direction = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
      var movement = direction * RUN_SPEED + state.boost;
      state.offset = Math.max(0, Math.min(MAX_OFFSET, state.offset + movement * dt));
      state.boost *= Math.pow(0.02, dt);
      renderWorld();

      state.elapsed = Date.now() - state.startTime;
      chronometer.textContent = formatTime(state.elapsed);

      setRunningVisual(direction !== 0 || Math.abs(state.boost) > 20);
      hitTest();
      if (!state.ended && state.offset >= WIN_OFFSET) endGame(true);
    }

    window.requestAnimationFrame(frame);
  }

  document.getElementById("playBtn").addEventListener("click", startGame);
  document.querySelectorAll(".restart").forEach(function (button) {
    button.addEventListener("click", function () {
      resetGame();
      startGame();
    });
  });

  document.addEventListener("keydown", function (event) {
    if (["ArrowRight", "ArrowLeft", "ArrowUp", "Space"].indexOf(event.code) !== -1) event.preventDefault();
    if (event.code === "ArrowRight" || event.code === "KeyD") {
      startGame();
      state.keys.right = true;
    } else if (event.code === "ArrowLeft" || event.code === "KeyA") {
      startGame();
      state.keys.left = true;
    } else if (event.code === "ArrowUp" || event.code === "KeyW" || event.code === "Space") {
      startGame();
      jump();
    }
  });

  document.addEventListener("keyup", function (event) {
    if (event.code === "ArrowRight" || event.code === "KeyD") state.keys.right = false;
    if (event.code === "ArrowLeft" || event.code === "KeyA") state.keys.left = false;
  });

  container.addEventListener("wheel", function (event) {
    event.preventDefault();
    startGame();
    state.boost += event.deltaY > 0 ? 260 : -180;
    state.boost = Math.max(-260, Math.min(420, state.boost));
  }, { passive: false });

  function bindHold(id, key, extra) {
    var button = document.getElementById(id);
    button.addEventListener("pointerdown", function (event) {
      event.preventDefault();
      startGame();
      state.keys[key] = true;
      if (extra) extra();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (type) {
      button.addEventListener(type, function () { state.keys[key] = false; });
    });
  }

  bindHold("leftBtn", "left");
  bindHold("rightBtn", "right");

  var jumpButton = document.getElementById("jumpBtn");
  jumpButton.addEventListener("pointerdown", function (event) {
    event.preventDefault();
    startGame();
    jump();
  });

  window.setInterval(function () {
    if (!state.started || state.ended) return;
    var bushes = world.querySelectorAll(".bush");
    for (var i = 0; i < bushes.length; i++) {
      bushes[i].classList.toggle("monster", Math.random() < 0.4);
    }
  }, 1800);

  renderBest();
  renderWorld();
  window.requestAnimationFrame(frame);
})();
