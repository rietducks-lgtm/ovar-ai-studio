let mode = "image";
let uploadedImageData = "";

const tabs = document.querySelectorAll(".tab");
const createBtn = document.getElementById("create");
const promptBox = document.getElementById("prompt");
const result = document.getElementById("result");
const hint = document.getElementById("hint");
const statusLabel = document.getElementById("connection-status");
const styleSelect = document.getElementById("style");
const ratioSelect = document.getElementById("ratio");

function setStatus(message) {
  if (statusLabel) statusLabel.textContent = message;
}

function showMessage(message, isError = false) {
  result.replaceChildren();
  result.classList.remove("hidden");
  const p = document.createElement("p");
  p.textContent = message;
  p.setAttribute("role", "status");
  p.style.color = isError ? "#ff9b9b" : "#d9c9e8";
  result.appendChild(p);
}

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
      alert("Please choose a PNG, JPG, or WEBP image.");
      uploadInput.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("Please choose an image smaller than 10 MB.");
      uploadInput.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      uploadedImageData = String(reader.result || "");
      result.replaceChildren();
      result.classList.remove("hidden");
      const preview = new Image();
      preview.alt = "Uploaded photo preview";
      preview.src = uploadedImageData;
      preview.style.width = "100%";
      preview.style.borderRadius = "16px";
      preview.style.marginTop = "10px";
      result.appendChild(preview);
      hint.textContent = "Photo ready. Describe the edit you want.";
      promptBox.value = "Edit this photo while preserving the person's recognizable facial features and natural appearance: ";
      promptBox.focus();
    };
    reader.onerror = () => alert("The photo could not be read. Please try another image.");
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
      createBtn.disabled = mode === "video";
      hint.textContent = mode === "image"
        ? "Ready to connect to your secure image-generation backend."
        : "Video generation is not connected yet.";
      result.classList.add("hidden");
    });
  });

  createBtn.addEventListener("click", async () => {
    const prompt = promptBox.value.trim();
    if (!prompt) {
      alert("Please describe your idea first.");
      promptBox.focus();
      return;
    }
    if (mode !== "image") return;

    let accessCode = sessionStorage.getItem("ovar_access_code") || "";
    if (!accessCode) {
      accessCode = window.prompt("Enter your OVAR studio access code. This is the private code configured in your hosting settings:");
      if (!accessCode) {
        hint.textContent = "An access code is needed to use the private image service.";
        return;
      }
      sessionStorage.setItem("ovar_access_code", accessCode);
    }

    createBtn.disabled = true;
    createBtn.textContent = "Creating your image…";
    hint.textContent = "Sending your request securely. This may take a minute.";
    showMessage("Preparing your image…");

    const style = styleSelect ? styleSelect.value : "Photorealistic";
    const ratio = ratioSelect ? ratioSelect.value : "Portrait 4:5";

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-OVAR-ACCESS-CODE": accessCode
        },
        body: JSON.stringify({
          prompt,
          style,
          ratio,
          image: uploadedImageData || null
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401) sessionStorage.removeItem("ovar_access_code");
        throw new Error(data.error || "The image service could not complete the request.");
      }
      if (!data.image) throw new Error("The image service returned no image.");

      result.replaceChildren();
      result.classList.remove("hidden");
      const image = new Image();
      image.alt = "Image created with OVAR AI STUDIO";
      image.src = "data:image/png;base64," + data.image;
      image.style.width = "100%";
      image.style.borderRadius = "16px";
      image.style.marginTop = "12px";
      result.appendChild(image);

      const download = document.createElement("a");
      download.href = image.src;
      download.download = "ovar-ai-studio.png";
      download.textContent = "⬇ Download image";
      download.className = "download-link";
      result.appendChild(download);

      hint.textContent = "Your image was created by the OpenAI image service.";
      setStatus("Image service connected");
      uploadedImageData = "";
      uploadInput.value = "";
    } catch (error) {
      showMessage(error.message || "Something went wrong. Please try again.", true);
      hint.textContent = "Check your hosting environment settings and try again.";
      if (/access code/i.test(error.message || "")) sessionStorage.removeItem("ovar_access_code");
    } finally {
      createBtn.disabled = mode === "video";
      createBtn.textContent = mode === "image" ? "✦ Generate image" : "▷ Video coming soon";
    }
  });
}
