module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const requiredCode = process.env.OVAR_ACCESS_CODE;

  if (!apiKey) {
    return res.status(503).json({ error: "The OpenAI API key has not been added to Vercel yet." });
  }
  if (!requiredCode) {
    return res.status(503).json({ error: "The studio access code has not been configured in Vercel yet." });
  }

  const suppliedCode = req.headers["x-ovar-access-code"];
  if (!suppliedCode || suppliedCode !== requiredCode) {
    return res.status(401).json({ error: "The studio access code is missing or incorrect.", code: "ACCESS_CODE_REQUIRED" });
  }

  const { prompt, style, ratio, imageData } = req.body || {};
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 12000) {
    return res.status(400).json({ error: "Please enter a prompt (up to 12,000 characters)." });
  }

  const sizeByRatio = {
    "Portrait 4:5": "1024x1536",
    "Vertical 9:16": "1024x1536",
    "Square 1:1": "1024x1024",
    "Landscape 16:9": "1536x1024"
  };
  const size = sizeByRatio[ratio] || "1024x1536";
  const finalPrompt = [
    prompt.trim(),
    style ? "Visual style: " + String(style).slice(0, 80) + "." : "",
    ratio ? "Composition: " + String(ratio).slice(0, 40) + " framing." : ""
  ].filter(Boolean).join("\n\n");

  try {
    let upstream;
    if (imageData) {
      const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageData);
      if (!match) {
        return res.status(400).json({ error: "Upload a PNG, JPEG, or WebP image." });
      }
      const imageBuffer = Buffer.from(match[2], "base64");
      if (imageBuffer.length > 3 * 1024 * 1024) {
        return res.status(413).json({ error: "Please use an image smaller than 4 MB." });
      }

      const extension = match[1] === "image/jpeg" ? "jpg" : match[1].split("/")[1];
      const form = new FormData();
      form.append("model", "gpt-image-2");
      form.append("prompt", finalPrompt);
      form.append("size", size);
      form.append("quality", "medium");
      form.append("image[]", new Blob([imageBuffer], { type: match[1] }), "reference." + extension);

      upstream = await fetch("https://api.openai.com/v1/images/edits", {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey },
        body: form
      });
    } else {
      upstream = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-image-2",
          prompt: finalPrompt,
          size,
          quality: "medium",
          output_format: "jpeg"
        })
      });
    }

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = payload && payload.error && payload.error.message
        ? payload.error.message
        : "The image service could not complete the request.";
      return res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502)
        .json({ error: message });
    }

    const image = payload && payload.data && payload.data[0] && payload.data[0].b64_json;
    if (!image) {
      return res.status(502).json({ error: "The image service returned no image. Please try again." });
    }

    return res.status(200).json({ image: "data:image/jpeg;base64," + image });
  } catch (error) {
    console.error("OVAR image generation error:", error);
    return res.status(500).json({ error: "Something went wrong while generating your image. Please try again." });
  }
};
