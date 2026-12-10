let mode = "image";
let credits = 20;

const tabs = document.querySelectorAll(".tab");
const createBtn = document.getElementById("create");
const promptBox = document.getElementById("prompt");
const result = document.getElementById("result");
const hint = document.getElementById("hint");
const creditsLabel = document.getElementById("credits");

if (!createBtn || !promptBox || !result || !hint || !creditsLabel) {
  console.error("OVAR AI STUDIO: a required page element is missing.");
} else {
  const uploadInput = document.createElement("input");
  uploadInput.type = "file";
  uploadInput.accept = "image/*";
  uploadInput.hidden = true;
  document.body.appendChild(uploadInput);

  const uploadBtn = document.createElement("button");
  uploadBtn.type = "button";
  uploadBtn.textContent = "📸 Upload a picture to change";
  uploadBtn.className = "tab";
  uploadBtn.style.width = "100%";
  uploadBtn.style.marginBottom = "12px";
  promptBox.parentNode.insertBefore(uploadBtn, promptBox);

  let uploadedImgUrl = "";

  uploadBtn.addEventListener("click", () => uploadInput.click());

  uploadInput.addEventListener("change", () => {
    const file = uploadInput.files && uploadInput.files[0];
    if (!file) return;

    if (uploadedImgUrl) URL.revokeObjectURL(uploadedImgUrl);
    uploadedImgUrl = URL.createObjectURL(file);

    result.replaceChildren();
    result.classList.remove("hidden");

    const preview = new Image();
    preview.alt = "Your uploaded photo preview";
    preview.src = uploadedImgUrl;
    preview.style.width = "100%";
    preview.style.borderRadius = "16px";
    preview.style.marginTop = "10px";
    result.appendChild(preview);

    hint.textContent = "Photo uploaded. Describe the changes you want.";
    promptBox.value = "Change this photo: ";
    promptBox.focus();
  });

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((item) => {
        item.classList.remove("active");
        item.setAttribute("aria-selected", "false");
      });

      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      mode = tab.dataset.mode || "image";
      createBtn.textContent = mode === "image" ? "✦ Generate image" : "▷ Generate video";
      result.classList.add("hidden");
      hint.textContent = mode === "image"
        ? "Image demo is ready."
        : "Video generation is not connected yet.";
    });
  });

  createBtn.addEventListener("click", () => {
    const prompt = promptBox.value.trim();

    if (!prompt) {
      alert("Please describe your idea first.");
      promptBox.focus();
      return;
    }

    if (mode === "video") {
      alert("Video generation is not connected yet. Image generation is available in this prototype.");
      return;
    }

    if (credits < 1) {
      alert("No demo credits left.");
      return;
    }

    credits -= 1;
    creditsLabel.textContent = String(credits);

    result.replaceChildren();
    result.classList.remove("hidden");

    const status = document.createElement("p");
    status.id = "resultText";
    status.textContent = "Preparing your image…";
    result.appendChild(status);

    hint.textContent = "Requesting an image from the external demo image service…";

    const seed = Math.floor(Math.random() * 999999);
    const url = "https://image.pollinations.ai/prompt/" +
      encodeURIComponent(prompt) +
      "?width=1024&height=1024&seed=" + seed + "&nologo=true";

    const generatedImage = new Image();
    generatedImage.alt = "AI-generated result";
    generatedImage.style.width = "100%";
    generatedImage.style.borderRadius = "16px";
    generatedImage.style.marginTop = "12px";

    generatedImage.onload = () => {
      status.textContent = "Your image is ready.";
      hint.textContent = "Image returned by the external demo service.";
    };

    generatedImage.onerror = () => {
      status.textContent = "The image could not be loaded. Please try again.";
      hint.textContent = "The external image service may be unavailable. Your demo credit was used.";
    };

    generatedImage.src = url;
    result.appendChild(generatedImage);
  });
}
