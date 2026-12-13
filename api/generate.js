const { timingSafeEqual } = require("crypto");

function constantTimeEquals(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const requiredCode = process.env.OVAR_ACCESS_CODE;

  if (!apiKey) {
    return res.status(503).json({ error: "OpenAI is not configured yet. Add OPENAI_API_KEY in Vercel and redeploy." });
  }
  if (!requiredCode) {
    return res.status(503).json({ error: "Studio access is not configured yet. Add OVAR_ACCESS_CODE in Vercel and redeploy." });
  }

  const suppliedCode = req.headers["x-ovar-access-code"];
  if (!constantTimeEquals(suppliedCode, requiredCode)) {
    return res.status(401).json({ error: "The studio access code is missing or incorrect.", code: "ACCESS_CODE_REQUIRED" });
  }

  const { prompt, style, ratio, imageData } = req.body || {};
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 12000) {
    return res.status(400).json({ error: "Please enter a prompt (up to 12,000 characters)." });
  }

  const allowedStyles = ["Photorealistic", "Cinematic", "Anime", "3D art", "Fashion editorial", "Fantasy"];
  const allowedRatios = ["Portrait 4:5", "Vertical 9:16", "Square 1:1", "Landscape 16:9"];
  const safeStyle = allowedStyles.includes(style) ? style : "Photorealistic";
  const safeRatio = allowedRatios.includes(ratio) ? ratio : "Portrait 4:5";

  const sizeByRatio = {
    "Portrait 4:5": "1024x1536",
    "Vertical 9:16": "1024x1536",
    "Square 1:1": "1024x1024",
    "Landscape 16:9": "1536x1024"
  };
  const size = sizeByRatio[safeRatio];

  const finalPrompt = [
    prompt.trim(),
    "Visual style: " + safeStyle + ".",
    "Composition: " + safeRatio + " framing."
  ].join("\n\n");

  try {
    let upstream;
    // Use the precision model for photo edits and the faster model for new images.
    // OPENAI_IMAGE_MODEL can override this default in Vercel when needed.
    const model = process.env.OPENAI_IMAGE_MODEL ||
      (imageData ? "gpt-image-2.6-sunburst" : "gpt-image-2.6-flare");

    if (imageData) {
      const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageData);
      if (!match) {
        return res.status(400).json({ error: "Upload a PNG, JPEG, or WebP image." });
      }

      const imageBuffer = Buffer.from(match[2], "base64");
      if (imageBuffer.length > 3 * 1024 * 1024) {
        return res.status(413).json({ error: "Please use an image no larger than 3 MB." });
      }
      if (!imageBuffer.length) {
        return res.status(400).json({ error: "The uploaded image is empty. Please choose another image." });
      }

      const extension = match[1] === "image/jpeg" ? "jpg" : match[1].split("/")[1];
      const form = new FormData();
      form.append("model", model);
      form.append("prompt", finalPrompt);
      form.append("size", size);
      form.append("quality", "medium");
      form.append("moderation", "auto");
      form.append("output_format", "jpeg");
      form.append("output_compression", "85");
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
          model,
          prompt: finalPrompt,
          size,
          quality: "medium",
          moderation: "auto",
          output_format: "jpeg",
          output_compression: 85,
          n: 1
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

module.exports.config = {
  api: {
    bodyParser: {
      // Base64 adds overhead; keep uploads below Vercel's 4.5 MB function limit.
      sizeLimit: "4.5mb"
    }
  }
};
