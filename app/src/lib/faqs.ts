export interface FAQ {
  question: string
  answer: string
}

export const MODEL_FAQS = (modelName: string, inputPrice: number, outputPrice: number): FAQ[] => {
  const ratio = (outputPrice / inputPrice).toFixed(1)
  const cost1kInput = ((inputPrice * 1000) / 1_000_000).toFixed(4)
  const cost10kInput = ((inputPrice * 10000) / 1_000_000).toFixed(4)
  return [
    {
      question: `How much does ${modelName} cost per token?`,
      answer: `As of May 2026, ${modelName} costs $${inputPrice.toFixed(inputPrice < 1 ? 3 : 2)} per 1 million input tokens and $${outputPrice.toFixed(outputPrice < 1 ? 3 : 2)} per 1 million output tokens — an output-to-input ratio of ${ratio}×. A 1,000-token input request costs $${cost1kInput}; a 10,000-token input request costs $${cost10kInput}. These prices are sourced from live OpenRouter data and verified against the provider's published pricing page.`,
    },
    {
      question: `How many tokens does ${modelName} support per request?`,
      answer: `${modelName}'s context window and per-request output cap are listed in the pricing table above. The context window is the maximum input + output combined; the output limit is how many tokens the model can generate in a single response. Most 2026 flagship models support at least 128,000-token context windows, with Gemini 2.5 Pro reaching 1 million tokens.`,
    },
    {
      question: `Is ${modelName} good for coding?`,
      answer: `${modelName}'s coding performance depends on its tier (see the badge above). Reasoning-tier models (OpenAI o3, DeepSeek R1) lead on hard algorithmic problems; balanced models like Claude Sonnet 4 and GPT-4o lead on long-context codebase work. For specifics, check the strengths section above and the /compare/best-models-for-coding ranking.`,
    },
    {
      question: `How does ${modelName} compare to other AI models?`,
      answer: `See the related models grid below this section for direct comparisons. ${modelName} is best understood relative to: (1) cheaper models in the same family (when speed matters more than capability), (2) competitor flagships at the same tier (for head-to-head decisions), and (3) reasoning models (when accuracy on hard problems outweighs cost).`,
    },
  ]
}

export const COMPARISON_FAQS: FAQ[] = [
  {
    question: 'How do I choose between AI models?',
    answer:
      'Match the model tier to the task complexity. As of May 2026: for hard reasoning use a reasoning-tier model (OpenAI o3, DeepSeek R1, Claude Opus 4 with extended thinking — $10–$15/1M input); for production workloads use a balanced model (Claude Sonnet 4 $3/1M, GPT-4o $2.50/1M, Gemini 2.5 Flash $0.30/1M); for high-volume classification or extraction use a fast model (Claude Haiku 4 $0.25/1M, GPT-4o mini $0.15/1M, Gemini 2.0 Flash $0.10/1M). Combined model routing — sending 80% of traffic to the cheap tier — usually cuts overall spend 60–80% without quality regressions on simple requests.',
  },
  {
    question: 'Is Claude better than GPT-4o?',
    answer:
      'They are close enough that the tiebreakers are usually pricing and integration fit. Claude Sonnet 4 wins on nuanced long-form writing, 200K vs 128K context window, and instruction-following on multi-step tasks. GPT-4o wins on native multimodal (image and audio input without external pipelines), a more mature function-calling ecosystem, and slightly lower input price ($2.50/1M vs $3/1M). Pure text? Largely a tie. Multimodal? GPT-4o. Long documents? Claude.',
  },
  {
    question: 'What is the cheapest AI model I can use in production?',
    answer:
      'As of May 2026, the budget tier in descending cost order: Llama 3.1 8B ($0.05/1M input), Gemini 1.5 Flash ($0.075/1M), Gemini 2.0 Flash ($0.10/1M), Mistral Small ($0.10/1M), Mistral Nemo ($0.15/1M, symmetric input/output), GPT-4o mini ($0.15/1M), and Claude Haiku 4 ($0.25/1M). For production reliability with broad ecosystem support, GPT-4o mini and Claude Haiku 4 are the safest cheap defaults; for cost-per-capability on long documents, Gemini 2.0 Flash wins outright thanks to its 1M-token context window.',
  },
  {
    question: 'When should I pay for a reasoning model?',
    answer:
      'Pay for reasoning (OpenAI o3, DeepSeek R1, o4-mini) when accuracy on hard logic, math, or multi-step coding is worth ~5–10× the per-token cost. As of May 2026, o3 costs $10/1M input vs GPT-4o\'s $2.50/1M — but on hard reasoning benchmarks o3 routinely closes failure modes that a non-reasoning model cannot solve at any prompt length. DeepSeek R1 ($0.55/1M input) is the cheapest reasoning model and exposes its chain-of-thought, useful for debugging.',
  },
]
