/* Browser rebuilds of three Glyph Lab pieces.
   These are demos, not the app: no account, no server, nothing leaves the page. */

(function () {
  "use strict";

  /* ---------------------------------------------------------------- Snake */

  var board = document.getElementById("snake-board");
  if (board) {
    /* The real toy draws on the 25×25 Glyph Matrix: a round field of LEDs, with a
       dim wall ring around a 17×17 play area (SnakeToyService: MAX_PLAY_AREA_SIZE 17). */
    var SIZE = 25;
    var WALL_MIN = 4;
    var WALL_MAX = 20;
    var MASK = [
      ".........#######.........",
      ".......###########.......",
      ".....###############.....",
      "....#################....",
      "...###################...",
      "..#####################..",
      "..#####################..",
      ".#######################.",
      ".#######################.",
      "#########################",
      "#########################",
      "#########################",
      "#########################",
      "#########################",
      "#########################",
      "#########################",
      "#########################",
      ".#######################.",
      ".#######################.",
      "..#####################..",
      "..#####################..",
      "...###################...",
      "....#################....",
      ".....###############.....",
      ".......###########.......",
      ".........#######........."
    ].join("");
    var CELLS = SIZE * SIZE;
    var cells = [];
    var wrap = document.getElementById("snake-wrap");
    var scoreEl = document.getElementById("snake-score");
    var bestEl = document.getElementById("snake-best");
    var startBtn = document.getElementById("snake-start");
    var statusEl = document.getElementById("snake-status");

    for (var i = 0; i < CELLS; i += 1) {
      var cell = document.createElement("span");
      cells.push(cell);
      if (MASK.charAt(i) === ".") cell.className = "off";
      board.appendChild(cell);
    }

    var snake, dir, nextDir, food, timer, score, alive;
    var best = Number(window.localStorage.getItem("glyph-lab-snake-best") || 0);
    bestEl.textContent = best;

    function inside(spot) {
      var sx = spot % SIZE;
      var sy = Math.floor(spot / SIZE);
      return sx > WALL_MIN && sx < WALL_MAX && sy > WALL_MIN && sy < WALL_MAX;
    }

    function randomFood() {
      var spot = Math.floor(Math.random() * CELLS);
      while (snake.indexOf(spot) !== -1 || !inside(spot)) {
        spot = Math.floor(Math.random() * CELLS);
      }
      return spot;
    }

    function paint() {
      for (var j = 0; j < cells.length; j += 1) {
        var jx = j % SIZE;
        var jy = Math.floor(j / SIZE);
        var ring = jx === WALL_MIN || jx === WALL_MAX || jy === WALL_MIN || jy === WALL_MAX;
        cells[j].className = MASK.charAt(j) === "." ? "off" : ring ? "wall" : "";
      }
      cells[food].className = "food";
      for (var k = 0; k < snake.length; k += 1) {
        cells[snake[k]].className = k === 0 ? "head" : "on";
      }
    }

    function reset() {
      snake = [12 * SIZE + 13, 12 * SIZE + 12, 12 * SIZE + 11];
      dir = 1;
      nextDir = 1;
      food = randomFood();
      score = 0;
      scoreEl.textContent = score;
      alive = true;
      paint();
    }

    function stop(message) {
      window.clearInterval(timer);
      timer = null;
      alive = false;
      statusEl.textContent = message;
      startBtn.textContent = "Play again";
    }

    function step() {
      dir = nextDir;
      var head = snake[0];
      var x = head % SIZE;
      var y = Math.floor(head / SIZE);

      if (dir === 1) x += 1;
      else if (dir === -1) x -= 1;
      else if (dir === SIZE) y += 1;
      else if (dir === -SIZE) y -= 1;

      if (x <= WALL_MIN || x >= WALL_MAX || y <= WALL_MIN || y >= WALL_MAX) {
        stop("Hit the edge. Score " + score + ".");
        return;
      }

      var next = y * SIZE + x;
      if (snake.indexOf(next) !== -1) {
        stop("Ran into itself. Score " + score + ".");
        return;
      }

      snake.unshift(next);
      if (next === food) {
        score += 1;
        scoreEl.textContent = score;
        food = randomFood();
        if (score > best) {
          best = score;
          bestEl.textContent = best;
          window.localStorage.setItem("glyph-lab-snake-best", String(best));
        }
      } else {
        snake.pop();
      }
      paint();
    }

    function start() {
      reset();
      window.clearInterval(timer);
      timer = null;
      statusEl.textContent = "Press an arrow to move";
      startBtn.textContent = "Restart";
      board.focus();
    }

    function begin() {
      if (timer || !alive) return;
      timer = window.setInterval(step, 135);
      statusEl.textContent = "Playing";
    }

    function turn(direction) {
      if (!alive) {
        start();
        return;
      }
      if (direction + dir === 0) {
        if (!timer) statusEl.textContent = "That way is your tail. Try another arrow.";
        return;
      }
      nextDir = direction;
      begin();
    }

    board.tabIndex = 0;
    board.addEventListener("keydown", function (event) {
      var key = event.key;
      var map = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: SIZE,
        ArrowUp: -SIZE
      };
      if (!(key in map)) return;
      event.preventDefault();
      turn(map[key]);
    });

    var buttons = board.parentNode.querySelectorAll("[data-dir]");
    for (var b = 0; b < buttons.length; b += 1) {
      buttons[b].addEventListener("click", function () {
        turn(Number(this.getAttribute("data-dir")));
      });
    }

    startBtn.addEventListener("click", function () {
      start();
    });

    reset();
    statusEl.textContent = "Press start, then an arrow key";
  }

  /* ----------------------------------------------------------- Caffeinate */

  var caffeine = document.getElementById("caffeine");
  if (caffeine) {
    var caffeinateBtn = document.getElementById("caffeine-toggle");
    var shapeBtns = document.querySelectorAll("[data-shape]");
    var lengthBtns = document.querySelectorAll("[data-minutes]");
    var cafeStatus = document.getElementById("caffeine-status");
    var timeEl = document.getElementById("caffeine-time");
    var wakeLock = null;
    var remaining = 60;
    var cafeTimer = null;

    function clock(seconds) {
      var m = Math.floor(seconds / 60);
      var s = seconds % 60;
      return m + ":" + (s < 10 ? "0" : "") + s;
    }

    function requestWakeLock() {
      if (!("wakeLock" in navigator)) return;
      navigator.wakeLock.request("screen").then(function (lock) {
        wakeLock = lock;
        lock.addEventListener("release", function () {
          wakeLock = null;
        });
      }).catch(function () {
        wakeLock = null;
      });
    }

    function releaseWakeLock() {
      if (wakeLock) {
        wakeLock.release().catch(function () {});
        wakeLock = null;
      }
    }

    function minutesLabel(minutes) {
      return minutes === 0 ? "Infinity" : minutes + (minutes === 1 ? " Minute" : " Minutes");
    }

    function selectedMinutes() {
      return Number(caffeinateBtn.getAttribute("data-minutes")) || 1;
    }

    function draw() {
      var total = selectedMinutes() * 60 || 1;
      timeEl.textContent = cafeTimer ? minutesLabel(selectedMinutes()) : "OFF";
      caffeine.style.setProperty("--fill", (cafeTimer ? (selectedMinutes() === 0 ? 100 : Math.max(0, remaining / total) * 100) : 0) + "%");
      if (cafeTimer) {
        caffeine.classList.add("on");
        caffeine.classList.remove("idle");
      } else {
        caffeine.classList.remove("on");
        caffeine.classList.add("idle");
      }
    }

    function stopCaffeine() {
      window.clearInterval(cafeTimer);
      cafeTimer = null;
      remaining = selectedMinutes() * 60;
      draw();
      releaseWakeLock();
      caffeinateBtn.textContent = "Caffeinate";
      cafeStatus.textContent = "Off";
    }

    function stopCafeTimer() {
      window.clearInterval(cafeTimer);
      cafeTimer = null;
      releaseWakeLock();
      caffeinateBtn.textContent = "Caffeinate";
    }

    caffeinateBtn.addEventListener("click", function () {
      if (cafeTimer) {
        stopCaffeine();
        return;
      }
      remaining = selectedMinutes() * 60;
      requestWakeLock();
      caffeinateBtn.textContent = "Stop";
      cafeStatus.textContent = "On";
      if (!("wakeLock" in navigator)) {
        cafeStatus.textContent = "Timer on; this browser cannot hold the screen awake";
      }
      cafeTimer = window.setInterval(function () {
        remaining -= 1;
        if (remaining <= 0 && selectedMinutes() > 0) {
          stopCafeTimer();
          cafeStatus.textContent = "Done";
          draw();
          cafeStatus.textContent = "Done";
          return;
        }
        if (wakeLock === null) requestWakeLock();
        draw();
      }, 1000);
      draw();
    });

    for (var s = 0; s < shapeBtns.length; s += 1) {
      shapeBtns[s].addEventListener("click", function () {
        for (var j = 0; j < shapeBtns.length; j += 1) {
          shapeBtns[j].setAttribute("aria-pressed", String(shapeBtns[j] === this));
        }
        caffeine.className = "caffeine " + this.getAttribute("data-shape") + (cafeTimer ? " on" : " idle");
      });
    }

    for (var l = 0; l < lengthBtns.length; l += 1) {
      lengthBtns[l].addEventListener("click", function () {
        for (var j = 0; j < lengthBtns.length; j += 1) {
          lengthBtns[j].setAttribute("aria-pressed", String(lengthBtns[j] === this));
        }
        caffeinateBtn.setAttribute("data-minutes", this.getAttribute("data-minutes"));
        if (!cafeTimer) {
          remaining = Number(this.getAttribute("data-minutes")) * 60;
          draw();
        }
      });
    }

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && cafeTimer && !wakeLock) {
        requestWakeLock();
      }
    });

    draw();
  }

  /* -------------------------------------------------------- Walkie Talkie */

  var talk = document.getElementById("talk");
  if (talk) {
    var talkStatus = document.getElementById("talk-status");
    var clipsEl = document.getElementById("talk-clips");
    var recorder = null;
    var chunks = [];
    var stream = null;
    var wantRecording = false;

    function addClip(url) {
      var empty = clipsEl.querySelector(".clip-empty");
      if (empty) empty.remove();
      var row = document.createElement("div");
      row.className = "clip";
      var audio = document.createElement("audio");
      audio.controls = true;
      audio.src = url;
      row.appendChild(audio);
      clipsEl.appendChild(row);
      while (clipsEl.querySelectorAll(".clip").length > 3) {
        clipsEl.removeChild(clipsEl.querySelector(".clip"));
      }
    }

    function stopTalk() {
      wantRecording = false;
      if (!recorder) return;
      recorder.stop();
      talk.classList.remove("recording");
      talk.setAttribute("aria-pressed", "false");
      document.querySelector(".walkie-foot").textContent = "standby";
    }

    function beginTalk() {
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        talkStatus.textContent = "This browser cannot record audio.";
        return;
      }
      wantRecording = true;
      talkStatus.textContent = "Starting…";
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (media) {
        if (!wantRecording) {
          media.getTracks().forEach(function (track) { track.stop(); });
          return;
        }
        stream = media;
        chunks = [];
        recorder = new MediaRecorder(media);
        recorder.ondataavailable = function (event) {
          if (event.data.size > 0) chunks.push(event.data);
        };
        recorder.onstop = function () {
          var blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
          addClip(URL.createObjectURL(blob));
          talkStatus.textContent = "Saved in this tab. Nothing was sent.";
          stream.getTracks().forEach(function (track) { track.stop(); });
          recorder = null;
          stream = null;
        };
        recorder.start();
        talk.classList.add("recording");
        talk.setAttribute("aria-pressed", "true");
        document.querySelector(".walkie-foot").textContent = "recording";
        talkStatus.textContent = "Recording. Let go to send.";
      }).catch(function () {
        talkStatus.textContent = "Microphone blocked. Allow it in the address bar and try again.";
      });
    }

    talk.addEventListener("pointerdown", function (event) {
      event.preventDefault();
      try {
        talk.setPointerCapture(event.pointerId);
      } catch (error) {
        /* Synthetic or unsupported pointer; the press still records. */
      }
      beginTalk();
    });
    talk.addEventListener("pointerup", stopTalk);
    talk.addEventListener("pointercancel", stopTalk);
    talk.addEventListener("pointerleave", function () {
      if (recorder) stopTalk();
    });

    talk.addEventListener("keydown", function (event) {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (!event.repeat) beginTalk();
    });
    talk.addEventListener("keyup", function (event) {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      stopTalk();
    });
  }
})();
