export async function generateImage(prompt: string): Promise<{ data: string; mimeType: string; model: string }> {
  const key = process.env.AI_OPENAI_API_KEY ?? process.env.OPENAI_API_KEY;
  if (!key) throw new Error('Image generation requires AI_OPENAI_API_KEY (or OPENAI_API_KEY) on the server. Text and vision providers do not automatically include image generation access.');
  const model = process.env.AI_OPENAI_IMAGE_MODEL ?? 'gpt-image-2.6-flare';
  const response = await fetch(`${(process.env.AI_OPENAI_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '')}/images/generations`, {
    method: 'POST',
    redirect: 'error',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, prompt, n: 1, size: '1024x1024', quality: 'medium', output_format: 'png' }),
    signal: AbortSignal.timeout(120000)
  });
  const payload = await response.json().catch(() => ({})) as { data?: Array<{ b64_json?: string }> ; error?: { message?: string } };
  const data = payload.data?.[0]?.b64_json;
  if (!response.ok || typeof data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    throw new Error(payload.error?.message ?? `Image generation failed (HTTP ${response.status}). Check the OpenAI image model access and API billing.`);
  }
  const bytes = Buffer.from(data, 'base64');
  if (!bytes.length || bytes.length > 12 * 1024 * 1024 || bytes.toString('base64') !== data) throw new Error('The image provider returned an invalid or oversized image.');
  return { data, mimeType: 'image/png', model };
}
