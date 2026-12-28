import type { Metadata } from 'next'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'
import ApiCostClient from './ApiCostClient'
import { calculatorRates } from '@/lib/models'

export const metadata: Metadata = buildMetadata({
  title: 'AI API Cost Estimator — Monthly Bill Calculator',
  description:
    'Estimate your monthly AI API bill. Enter average tokens per request, request volume, and choose a model to project your monthly costs across Claude, GPT-4o, Gemini, and more.',
  path: '/tools/api-cost-estimator',
})

const HOW_TO_STEPS = [
  {
    name: 'Set average tokens per request',
    text: 'Enter the typical input and output token counts for a single API call to your AI model.',
  },
  {
    name: 'Set daily request volume',
    text: 'Estimate how many requests your application will make per day — start with current usage or a conservative projection.',
  },
  {
    name: 'Compare base and cache costs',
    text: 'Compare the uncached 30-day totals or open Prompt caching to price a reusable prefix on a selected route.',
  },
]

export default function ApiCostEstimatorPage() {
  return (
    <ToolPage title="Monthly API cost" path="/tools/api-cost-estimator"
      intro="Estimate your monthly bill from request volume and tokens per request." narrow
      instructions={{ name: "Monthly API cost", description: "Project monthly API costs from token usage and request volume.",
        url: SITE_URL + '/tools/api-cost-estimator', totalTime: 'PT1M', steps: HOW_TO_STEPS }}>
      <ApiCostClient models={calculatorRates} />
      <RelatedPages pages={[
        { href: '/blog/building/ai-saas-cost-per-user-calculation', label: 'Estimate cost per active user' },
        { href: '/tools/token-to-usd', label: 'Price a single request' },
        { href: '/blog/building/ai-api-budget-worksheet', label: 'API budget worksheet' },
      ]} />
    </ToolPage>
  )
}
