const MAX_IMAGE_CHARS = 4 * 1024 * 1024;

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const accessCode = process.env.OVAR_ACCESS_CODE;
  if (!apiKey || !accessCode) {
    return sendJson(res, 503, {
      error: "The secure image service is not configured yet. Add OPENAI_API_KEY and OVAR_ACCESS_CODE to your hosting environment."
    });
  }

  const suppliedCode = req.headers["x-ovar-access-code"];
  if (typeof suppliedCode !== "string" || suppliedCode.length > 200 || suppliedCode !== accessCode) {
    return sendJson(res, 401, { error: "Access code is missing or incorrect. Please try again." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 4000) {
      return sendJson(res, 400, { error: "Enter a prompt of 1 to 4,000 characters." });
    }

    const style = typeof body.style === "string" ? body.style.slice(0, 60) : "Photorealistic";
    const ratio = typeof body.ratio === "string" ? body.ratio : "Portrait 4:5";
    const sizeMap = {
      "Portrait 4:5": "1024x1280",
      "Vertical 9:16": "1024x1824",
      "Square 1:1": "1024x1024",
      "Landscape 16:9": "1536x864"
    };
    const size = sizeMap[ratio] || sizeMap["Portrait 4:5"];
    const finalPrompt = style === "Photorealistic" ? prompt : style + " style. " + prompt;

    let endpoint = "https://api.openai.com/v1/images/generations";
    let payload;

    if (body.image) {
      if (typeof body.image !== "string" ||
          body.image.length > MAX_IMAGE_CHARS ||
          !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image)) {
        return sendJson(res, 400, { error: "The uploaded image is invalid or too large. Use PNG, JPG, or WEBP under 3 MB." });
      }
      endpoint = "https://api.openai.com/v1/images/edits";
      payload = {
        model: "gpt-image-2.6-flare",
        images: [{ image_url: body.image }],
        prompt: finalPrompt,
        size,
        quality: "medium",
        output_format: "jpeg",
        output_compression: 85,
        n: 1
      };
    } else {
      payload = {
        model: "gpt-image-2.6-flare",
        prompt: finalPrompt,
        size,
        quality: "medium",
        output_format: "jpeg",
        output_compression: 85,
        n: 1
      };
    }

    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = result?.error?.message || "The image provider rejected the request.";
      console.error("OpenAI image request failed:", upstream.status, message);
      return sendJson(res, upstream.status === 429 ? 429 : 502, {
        error: upstream.status === 429
          ? "The image service is busy or its usage limit has been reached. Check your API billing and limits."
          : "Image generation failed. Check that your API project has image-generation access and try again."
      });
    }

    const image = result?.data?.[0]?.b64_json;
    if (!image) return sendJson(res, 502, { error: "The image provider returned an empty result." });
    return sendJson(res, 200, { image });
  } catch (error) {
    console.error("OVAR image endpoint error:", error);
    return sendJson(res, 500, { error: "The server could not process that request. Please try again." });
  }
};
