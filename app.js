let mode = "image";
let credits = 20;
const tabs = document.querySelectorAll(".tab");
const create = document.getElementById("createBtn");
const promptBox = document.getElementById("prompt");
const result = document.getElementById("result");
const hint = document.getElementById("hint");
const uploadInput = document.createElement("input");
uploadInput.type = "file";
uploadInput.accept = "image/*";
uploadInput.style.display = "none";
document.body.appendChild(uploadInput);
const uploadBtn = document.createElement("button");
uploadBtn.textContent = "📸 Upload a picture to change";
uploadBtn.style.width = "100%";
uploadBtn.style.padding = "12px";
uploadBtn.style.marginTop = "10px";
uploadBtn.style.borderRadius = "12px";
promptBox.parentNode.insertBefore(uploadBtn, promptBox);
let uploadedImgUrl = "";
uploadBtn.addEventListener("click", () => uploadInput.click());
uploadInput.addEventListener("change", () => {
  const file = uploadInput.files[0];
  if (!file) return;
  uploadedImgUrl = URL.createObjectURL(file);
  const preview = new Image();
  preview.src = uploadedImgUrl;
  preview.style.width = "100%";
  preview.style.borderRadius = "16px";
  preview.style.marginTop = "10px";
  result.classList.remove("hidden");
  result.appendChild(preview);
  hint.textContent = "Photo uploaded! Now describe how to change it below";
  promptBox.value = "Change this photo: ";
});
tabs.forEach(tab => tab.addEventListener("click", () => {
  tabs.forEach(t => { t.classList.remove("active"); });
  tab.classList.add("active");
  mode = tab.dataset.mode;
  create.textContent = mode === "image" ? "Create image" : "Create video";
  result.classList.add("hidden");
}));
create.addEventListener("click", () => {
  const prompt = promptBox.value.trim();
  if (!prompt) { alert("Please describe your idea"); return; }
  if (credits < 1) { alert("No credits left"); return; }
  credits -= 1;
  document.getElementById("credits").textContent = credits + " demo credits";
  document.getElementById("resultText").textContent = "Generating: " + prompt;
  result.classList.remove("hidden");
  hint.textContent = "Generating real image... wait a few seconds";
  const seed = Math.floor(Math.random() * 999999);
  const url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt) + "?width=1024&height=1024&seed=" + seed + "&nologo=true";
  const img = new Image();
  img.src = url;
  img.style.width = "100%";
  img.style.borderRadius = "16px";
  img.style.marginTop = "12px";
  img.onload = () => {
    document.getElementById("resultText").textContent = "Done! " + prompt;
    hint.textContent = "Real image generated with OVAR AI";
  };
  result.appendChild(img);
});
const create = document.getElementById("createBtn");
