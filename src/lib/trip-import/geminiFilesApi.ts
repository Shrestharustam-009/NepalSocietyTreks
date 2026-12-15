import "server-only";

export interface GeminiUploadedFile {
  fileUri: string;
  fileName: string;
  mimeType: string;
}

/**
 * Streams large PDFs (> 8 MB, up to Gemini's 50 MB / 1,000-page PDF limit)
 * directly to the Gemini Files API via resumable upload instead of base64-encoding
 * them into a massive inline JSON request body.
 */
export async function uploadPdfToGeminiFilesApi(params: {
  buffer: Buffer;
  filename: string;
  apiKey: string;
  mimeType?: string;
}): Promise<GeminiUploadedFile> {
  const mimeType = params.mimeType || "application/pdf";
  const displayName = params.filename.slice(0, 120);

  // Step 1: Initiate resumable upload session
  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(
      params.apiKey
    )}`,
    {
      method: "POST",
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(params.buffer.length),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: displayName } }),
      signal: AbortSignal.timeout(30000),
    }
  );

  if (!startRes.ok) {
    const errText = await startRes.text().catch(() => "");
    throw new Error(
      `Gemini Files API start upload failed (HTTP ${startRes.status}): ${errText.slice(0, 200)}`
    );
  }

  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) {
    throw new Error("Gemini Files API did not return an upload URL.");
  }

  // Step 2: Upload raw PDF bytes in one streamed PUT/POST
  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Length": String(params.buffer.length),
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body: new Uint8Array(params.buffer),
    signal: AbortSignal.timeout(180000),
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => "");
    throw new Error(
      `Gemini Files API upload failed (HTTP ${uploadRes.status}): ${errText.slice(0, 200)}`
    );
  }

  const uploaded = (await uploadRes.json()) as {
    file?: { name?: string; uri?: string; state?: string; mimeType?: string };
  };

  const fileName = uploaded.file?.name;
  let fileUri = uploaded.file?.uri;
  let state = uploaded.file?.state || "ACTIVE";

  if (!fileName || !fileUri) {
    throw new Error("Gemini Files API response missing file name or URI.");
  }

  // Step 3: Poll until file state becomes ACTIVE (usually immediate for PDFs)
  for (let attempt = 0; attempt < 25 && state === "PROCESSING"; attempt++) {
    await new Promise((r) => setTimeout(r, 1500));
    const statusRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${encodeURIComponent(
        params.apiKey
      )}`,
      { signal: AbortSignal.timeout(15000) }
    );
    if (statusRes.ok) {
      const statusJson = (await statusRes.json()) as {
        state?: string;
        uri?: string;
      };
      state = statusJson.state || "ACTIVE";
      if (statusJson.uri) fileUri = statusJson.uri;
    }
  }

  if (state === "FAILED") {
    throw new Error("Gemini Files API failed to process the uploaded PDF.");
  }

  return { fileUri, fileName, mimeType };
}

/** Always deletes temporary uploaded PDFs from Gemini Files API after extraction. */
export async function deleteGeminiUploadedFile(
  fileName: string,
  apiKey: string
): Promise<void> {
  if (!fileName || !apiKey) return;
  try {
    await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "DELETE",
        signal: AbortSignal.timeout(10000),
      }
    );
  } catch {
    // Non-fatal best-effort cleanup (Gemini also auto-expires files in 48h)
  }
}
