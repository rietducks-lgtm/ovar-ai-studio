let mode = "image";
let uploadedImageData = "";

const tabs = document.querySelectorAll(".tab");
const createBtn = document.getElementById("create");
const promptBox = document.getElementById("prompt");
const result = document.getElementById("result");
const hint = document.getElementById("hint");

if (!createBtn || !promptBox || !result || !hint) {
  console.error("OVAR AI STUDIO: a required page element is missing.");
} else {
  const uploadInput = document.createElement("input");
  uploadInput.type = "file";
  uploadInput.accept = "image/png,image/jpeg,image/webp";
  uploadInput.hidden = true;
  document.body.appendChild(uploadInput);

  const uploadBtn = document.createElement("button");
  uploadBtn.type = "button";
  uploadBtn.textContent = "📸 Upload a picture to edit";
  uploadBtn.className = "tab";
  uploadBtn.style.width = "100%";
  uploadBtn.style.marginBottom = "12px";
  promptBox.parentNode.insertBefore(uploadBtn, promptBox);

  uploadBtn.addEventListener("click", () => uploadInput.click());

  uploadInput.addEventListener("change", () => {
    const file = uploadInput.files && uploadInput.files[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      alert("Please choose a PNG, JPEG, or WebP image.");
      uploadInput.value = "";
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      alert("Please choose an image no larger than 3 MB.");
      uploadInput.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      uploadedImageData = String(reader.result || "");
      result.replaceChildren();
      const preview = new Image();
      preview.alt = "Photo selected for editing";
      preview.src = uploadedImageData;
      preview.style.width = "100%";
      preview.style.borderRadius = "16px";
      result.appendChild(preview);
      result.classList.remove("hidden");
      hint.textContent = "Photo ready. Describe the changes you want, then generate.";
      if (!promptBox.value.trim()) promptBox.value = "Edit this photo while preserving the person's identity and natural features: ";
      promptBox.focus();
    };
    reader.onerror = () => alert("The selected photo could not be read. Please try another.");
    reader.readAsDataURL(file);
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
      createBtn.textContent = mode === "image" ? "✦ Generate image" : "▷ Video coming soon";
      if (mode === "video") hint.textContent = "Video needs a separate provider; OpenAI’s Videos API is no longer available. Image generation is ready.";
      else hint.textContent = "Create a new image or upload a photo to edit.";
    });
  });

  createBtn.addEventListener("click", async () => {
    const prompt = promptBox.value.trim();
    if (!prompt) {
      alert("Please describe your idea first.");
      promptBox.focus();
      return;
    }
    if (mode === "video") {
      alert("Video generation is not connected yet. It needs a separate video provider. Please choose Image for now.");
      return;
    }

    let accessCode = sessionStorage.getItem("ovarAccessCode");
    if (!accessCode) {
      accessCode = window.prompt("Enter your OVAR AI STUDIO access code:");
      if (!accessCode) return;
    }

    createBtn.disabled = true;
    createBtn.textContent = "Creating your image…";
    result.replaceChildren();
    result.classList.remove("hidden");
    const status = document.createElement("p");
    status.textContent = "Sending your request to OpenAI. This can take a little while…";
    result.appendChild(status);
    hint.textContent = "Generating with OpenAI. Image requests may take up to two minutes.";

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-ovar-access-code": accessCode
        },
        body: JSON.stringify({
          prompt,
          style: document.getElementById("style")?.value || "Photorealistic",
          ratio: document.getElementById("ratio")?.value || "Portrait 4:5",
          imageData: uploadedImageData || null
        })
      });

      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        sessionStorage.removeItem("ovarAccessCode");
        throw new Error("The access code was incorrect. Please tap Generate again and enter the correct code.");
      }
      if (!response.ok) throw new Error(data.error || "Image generation failed.");

      sessionStorage.setItem("ovarAccessCode", accessCode);
      const generatedImage = new Image();
      generatedImage.alt = "Your AI-generated image";
      generatedImage.src = data.image;
      generatedImage.style.width = "100%";
      generatedImage.style.borderRadius = "16px";
      generatedImage.style.marginTop = "12px";
      generatedImage.onload = () => {
        status.textContent = "Your image is ready.";
        hint.textContent = "Generated by OpenAI. You can long-press the image to save it.";
      };
      result.appendChild(generatedImage);

      const download = document.createElement("a");
      download.href = data.image;
      download.download = "ovar-ai-studio-creation.jpg";
      download.textContent = "⬇ Download image";
      download.className = "tab";
      download.style.display = "inline-block";
      download.style.marginTop = "12px";
      download.style.textDecoration = "none";
      result.appendChild(download);
    } catch (error) {
      status.textContent = error.message || "Something went wrong. Please try again.";
      hint.textContent = "Check your access code and Vercel environment variables if the problem continues.";
    } finally {
      createBtn.disabled = false;
      createBtn.textContent = mode === "image" ? "✦ Generate image" : "▷ Video coming soon";
    }
  });
}
