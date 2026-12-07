let mode = "image";
let credits = 20;
const tabs = document.querySelectorAll(".tab");
const create = document.getElementById("create");
const promptBox = document.getElementById("prompt");
const result = document.getElementById("result");
const hint = document.getElementById("hint");

tabs.forEach(tab => tab.addEventListener("click", () => {
  tabs.forEach(t => { t.classList.remove("active"); t.setAttribute("aria-selected","false"); });
  tab.classList.add("active"); tab.setAttribute("aria-selected","true");
  mode = tab.dataset.mode;
  create.textContent = mode === "image" ? "✦ Generate image" : "▷ Generate video";
  hint.textContent = mode === "image"
    ? "Demo only: image generation will be connected in a later build."
    : "Demo only: video generation will be connected in a later build.";
  result.classList.add("hidden");
}));

create.addEventListener("click", () => {
  const prompt = promptBox.value.trim();
  if (!prompt) { alert("Please describe what you want to create first."); promptBox.focus(); return; }
  if (credits < 1) { alert("No demo credits left."); return; }
  credits -= 1;
  document.getElementById("credits").textContent = credits;
  document.getElementById("resultText").textContent =
    `Demo request saved locally: ${mode.toUpperCase()} · ${document.getElementById("style").value} · ${prompt}`;
  result.classList.remove("hidden");
  hint.textContent = "This is a clickable prototype. No real image or video has been generated and no payment has been taken.";
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
