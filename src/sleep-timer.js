// Turns the radio off after a chosen time. The last minute fades out gently.
const FADE_TIME = 60000;

export function initSleepTimer({ onFade, onExpire }) {
  const buttons = [...document.querySelectorAll("[data-sleep-minutes]")];
  const status = document.querySelector("#sleepStatus"), cancelButton = document.querySelector("#cancelSleep");
  let deadline = 0, minutes = 0, ticker;

  function render() {
    buttons.forEach((button) => {
      const active = deadline > 0 && Number(button.dataset.sleepMinutes) === minutes;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    cancelButton.hidden = !deadline;
    status.textContent = deadline ? `Slukker kl. ${new Intl.DateTimeFormat("da-DK", { hour: "2-digit", minute: "2-digit" }).format(deadline)}` : "";
  }
  function cancel() {
    clearInterval(ticker);
    deadline = 0;
    onFade(1);
    render();
  }
  // Compare with the clock: timers can be delayed while the screen is off.
  function tick() {
    const left = deadline - Date.now();
    if (left <= 0) { onExpire(); cancel(); }
    else onFade(Math.min(1, left / FADE_TIME) ** 2);
  }
  buttons.forEach((button) => button.addEventListener("click", () => {
    cancel();
    minutes = Number(button.dataset.sleepMinutes);
    deadline = Date.now() + minutes * 60000;
    ticker = setInterval(tick, 1000);
    render();
  }));
  cancelButton.addEventListener("click", () => { cancel(); buttons[0].focus({ preventScroll: true }); });
  render();
  return { isActive: () => deadline > 0 };
}
