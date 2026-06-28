/**
 * OpenAI 提供商
 * 文本模型: gpt-4o-mini
 * 图片+文本模型: gpt-4o
 */
export async function callOpenAI(prompt: string, imageBase64?: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY 未配置');

  const model = imageBase64 ? 'gpt-4o' : 'gpt-4o-mini';

  const messages: any[] = [
    {
      role: 'user',
      content: imageBase64
        ? [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
            },
          ]
        : prompt,
    },
  ];

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, max_tokens: 4096 }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenAI API 错误 ${response.status}: ${err}`);
  }

  const data = await response.json() as any;
  return data.choices?.[0]?.message?.content ?? '';
}
