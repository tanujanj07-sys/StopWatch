const hoursElement = document.getElementById("hours");
const minutesElement = document.getElementById("minutes");
const secondsElement = document.getElementById("seconds");
const millisecondsElement = document.getElementById("milliseconds");

const statusText = document.getElementById("statusText");
const currentLapElement = document.getElementById("currentLap");
const lapCountElement = document.getElementById("lapCount");

const startButton = document.getElementById("startButton");
const pauseButton = document.getElementById("pauseButton");
const lapButton = document.getElementById("lapButton");
const resetButton = document.getElementById("resetButton");

const lapTableBody = document.getElementById("lapTableBody");
const clearLapsButton = document.getElementById("clearLapsButton");

const fastestLapElement = document.getElementById("fastestLap");
const slowestLapElement = document.getElementById("slowestLap");
const averageLapElement = document.getElementById("averageLap");

const themeButton = document.getElementById("themeButton");
const notification = document.getElementById("notification");

let isRunning = false;
let animationFrameId = null;
let startTimestamp = 0;
let elapsedBeforeStart = 0;
let lastLapTotal = 0;
let laps = [];

function padNumber(number, digits = 2) {
  return String(number).padStart(digits, "0");
}

function formatTime(milliseconds) {
  const totalCentiseconds = Math.floor(milliseconds / 10);

  const centiseconds = totalCentiseconds % 100;
  const totalSeconds = Math.floor(totalCentiseconds / 100);

  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);

  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  return `${padNumber(hours)}:${padNumber(minutes)}:${padNumber(seconds)}.${padNumber(centiseconds)}`;
}

function updateDisplay(elapsedMilliseconds) {
  const totalCentiseconds = Math.floor(elapsedMilliseconds / 10);

  const centiseconds = totalCentiseconds % 100;
  const totalSeconds = Math.floor(totalCentiseconds / 100);

  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);

  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  hoursElement.textContent = padNumber(hours);
  minutesElement.textContent = padNumber(minutes);
  secondsElement.textContent = padNumber(seconds);
  millisecondsElement.textContent = padNumber(centiseconds);

  currentLapElement.textContent = formatTime(
    Math.max(0, elapsedMilliseconds - lastLapTotal)
  );
}

function getElapsedTime() {
  if (!isRunning) {
    return elapsedBeforeStart;
  }

  return elapsedBeforeStart + (performance.now() - startTimestamp);
}

function animationLoop() {
  updateDisplay(getElapsedTime());

  if (isRunning) {
    animationFrameId = requestAnimationFrame(animationLoop);
  }
}

function startStopwatch() {
  if (isRunning) {
    return;
  }

  isRunning = true;
  startTimestamp = performance.now();

  startButton.disabled = true;
  pauseButton.disabled = false;
  lapButton.disabled = false;
  statusText.textContent = "Stopwatch is running";

  animationFrameId = requestAnimationFrame(animationLoop);
}

function pauseStopwatch() {
  if (!isRunning) {
    return;
  }

  elapsedBeforeStart += performance.now() - startTimestamp;
  isRunning = false;

  cancelAnimationFrame(animationFrameId);
  updateDisplay(elapsedBeforeStart);

  startButton.disabled = false;
  pauseButton.disabled = true;
  lapButton.disabled = true;
  statusText.textContent = "Paused";
}

function resetStopwatch() {
  isRunning = false;

  cancelAnimationFrame(animationFrameId);

  startTimestamp = 0;
  elapsedBeforeStart = 0;
  lastLapTotal = 0;
  laps = [];

  updateDisplay(0);
  renderLaps();

  startButton.disabled = false;
  pauseButton.disabled = true;
  lapButton.disabled = true;
  statusText.textContent = "Ready to start";

  showNotification("Stopwatch reset");
}

function recordLap() {
  if (!isRunning) {
    return;
  }

  const currentTotal = getElapsedTime();
  const lapTime = currentTotal - lastLapTotal;

  laps.push({
    id: Date.now(),
    number: laps.length + 1,
    lapTime,
    totalTime: currentTotal
  });

  lastLapTotal = currentTotal;

  renderLaps();
  updateDisplay(currentTotal);
  showNotification(`Lap ${laps.length} recorded`);
}

function renderLaps() {
  lapCountElement.textContent = laps.length;

  if (laps.length === 0) {
    lapTableBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="4">No laps recorded yet.</td>
      </tr>
    `;

    fastestLapElement.textContent = "--:--:--.--";
    slowestLapElement.textContent = "--:--:--.--";
    averageLapElement.textContent = "--:--:--.--";
    return;
  }

  const lapTimes = laps.map((lap) => lap.lapTime);
  const fastestTime = Math.min(...lapTimes);
  const slowestTime = Math.max(...lapTimes);

  const totalLapTime = lapTimes.reduce(
    (total, lapTime) => total + lapTime,
    0
  );

  const averageTime = totalLapTime / lapTimes.length;

  fastestLapElement.textContent = formatTime(fastestTime);
  slowestLapElement.textContent = formatTime(slowestTime);
  averageLapElement.textContent = formatTime(averageTime);

  lapTableBody.innerHTML = laps
    .slice()
    .reverse()
    .map((lap) => {
      const bestClass =
        lap.lapTime === fastestTime ? "best-lap" : "";

      return `
        <tr>
          <td class="lap-number">Lap ${lap.number}</td>
          <td class="${bestClass}">
            ${formatTime(lap.lapTime)}
          </td>
          <td>${formatTime(lap.totalTime)}</td>
          <td>
            <button
              class="delete-lap"
              data-id="${lap.id}"
            >
              Delete
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function deleteLap(lapId) {
  const lapIndex = laps.findIndex((lap) => lap.id === lapId);

  if (lapIndex === -1) {
    return;
  }

  const deletedLap = laps[lapIndex];

  if (lapIndex === laps.length - 1) {
    lastLapTotal -= deletedLap.lapTime;
  }

  laps.splice(lapIndex, 1);

  laps = laps.map((lap, index) => ({
    ...lap,
    number: index + 1
  }));

  renderLaps();
  updateDisplay(getElapsedTime());
  showNotification("Lap deleted");
}

function clearLaps() {
  if (laps.length === 0) {
    showNotification("There are no laps to clear");
    return;
  }

  const shouldClear = confirm("Clear all recorded laps?");

  if (!shouldClear) {
    return;
  }

  laps = [];
  lastLapTotal = 0;

  renderLaps();
  updateDisplay(getElapsedTime());
  showNotification("All laps cleared");
}

function showNotification(message) {
  notification.textContent = message;
  notification.classList.add("show");

  setTimeout(() => {
    notification.classList.remove("show");
  }, 2200);
}

function loadTheme() {
  const darkModeEnabled =
    localStorage.getItem("stopwatchDarkMode") === "true";

  if (darkModeEnabled) {
    document.body.classList.add("dark-mode");
    themeButton.textContent = "☀️";
  }
}

startButton.addEventListener("click", startStopwatch);
pauseButton.addEventListener("click", pauseStopwatch);
lapButton.addEventListener("click", recordLap);
resetButton.addEventListener("click", resetStopwatch);
clearLapsButton.addEventListener("click", clearLaps);

lapTableBody.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".delete-lap");

  if (!deleteButton) {
    return;
  }

  deleteLap(Number(deleteButton.dataset.id));
});

themeButton.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");

  const darkModeEnabled = document.body.classList.contains("dark-mode");

  localStorage.setItem("stopwatchDarkMode", darkModeEnabled);
  themeButton.textContent = darkModeEnabled ? "☀️" : "🌙";
});

loadTheme();
updateDisplay(0);
renderLaps();