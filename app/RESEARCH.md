# TokenRate research and distribution

Reviewed December 24, 2026. The new URLs below refer to the local export until release. No promotion or deployment is part of the research job.

## What each page answers

| Page | Reader's question | Evidence and next action |
| --- | --- | --- |
| [Token to USD](https://tokenrate.dev/tools/token-to-usd) | What does this token volume cost? | Base-rate totals. Carry input and output into a per-call comparison. |
| [Words to tokens](https://tokenrate.dev/tools/words-to-tokens) | How large is my prompt? | Local estimate with exact reference counts only on matching study strings. |
| [Tokenizer comparison](https://tokenrate.dev/blog/fundamentals/tokenizer-comparison) | How far apart are tokenizer counts on identical text? | Nine raw inputs, pinned code and 27 observations. |
| [Workload study](https://tokenrate.dev/blog/comparisons/workload-cost-benchmarks) | When does the output mix reverse a price comparison? | Controlled token budgets, worked crossover and separate optional evaluation protocol. |
| [Price index](https://tokenrate.dev/changes) | Have the same models become cheaper? | Fixed revisions, market median, dated observations, creator filters and aggregate CSV. |
| [December baseline](https://tokenrate.dev/blog/comparisons/ai-price-report-2026-12) | What changed during December 18–24? | Seven observations and primary-source notices. The older rolling report still answers which listings are cheapest for two examples today. |

The workspace Search Console summary for October and November identifies mixed token conversion queries as the strongest acquisition path. Preserve the converter URL, default view and visible comparison link above its long table. There was no authenticated live Search Console or Bing query export available. [Google Trends' AI overview](https://trends.withgoogle.com/trends/us/artificial-intelligence-search-trends/) gives broader task-oriented context only. No term-level trend, volume, difficulty or ranking inference was used.

The audit follows [Google's link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), [people-first guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [dataset documentation](https://developers.google.com/search/docs/appearance/structured-data/dataset) and [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a). The production checker traverses ordinary links between indexable pages, validates canonical URLs, descriptions, primary headings, structured data, social tags, download links and workload parameters. Query variants keep the clean tool canonical. Articles use the existing consent-gated placement. Calculator results carry no promotion or sponsored ordering.

## Competitive review

- [Price Per Token](https://pricepertoken.com/), [BenchLM](https://benchlm.ai/llm-pricing) and [LLM Stats](https://llm-stats.com/) cover price comparison, rankings or releases. A reader choosing between two quotes needs to know where their own output length changes the winner.
- [Artificial Analysis](https://artificialanalysis.ai/methodology) separates capability and inference metrics. Keep normalized price scenarios separate from measured quality. The evaluation runner records accepted work and paid retries, a concern in [developer discussions of task cost](https://www.reddit.com/r/mlops/comments/1w91don).
- [OpenRouter](https://openrouter.ai/blog/how-much-does-an-ai-token-cost/) also measures multilingual token counts. The contribution here is a downloadable paired serialization experiment, exact tokenizer revisions and a local text estimator that distinguishes matching examples from edits. Avoid claims of being first.
- Compare direct terms against [OpenAI](https://developers.openai.com/api/docs/pricing), [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) and [Google](https://aistudio.google.com/docs/pricing). Sources and checked dates travel with the research. A routed listing can change independently of a direct contract.

## Reproduction and maintenance

Run commands from the app directory. The production export and tests require no model key or Python dependency.

1. Run `npm run build:models` to refresh the daily catalog. The append-only UTC history retains the old input/output/revision tuples. An optional per-ID cache array adds read, write and one-hour write, starting December 24. Missing observations stay blank. Do not infer cache history from today's rates. No database migration is needed.
2. The five-model basket uses the first observation's exact revisions. Workload definitions are in `src/lib/workloads.json`. Keep the five index definitions stable. For a permanently retired member, publish a separately named new series with a documented base date. Do not silently join series. CSV contains derived statistics only. The existing Models.dev export excludes third-party overrides. Review `content/scheduled-prices.json` before its review cutoff. The Google schedule supersedes an early community quote. The first date marks the start of verified coverage.
3. Verify provider changes and update `content/direct-prices.json` and `content/provider-events.json` with source, dates, thresholds and explicit batch values. These are manually reviewed. OpenRouter base and prompt-band observations refresh automatically. The calculators use the higher band above the listed prompt threshold. Time-of-day rules, negotiated rates and taxes are excluded. The dated December 17 tables retain their original assumptions with a separate correction note.
4. The existing daily job runs `node scripts/monthly-report.mjs` on each refresh. At UTC month end it queues at most one new file in `content/blog-drafts`. A regular draft needs 20 observations, a verified source, the same closing timestamp as the catalog, complete fixed endpoints and a material move of at least 5% on a matched listing or a dated notice. It skips existing drafts and published months. Use `--draft` for a manual run or `--baseline` for an initial partial period with two or more samples. Check actual causes, availability, ties, announcements, dates, links and developer implications before running `npm run approve:draft -- ai-price-report-YYYY-MM`. The approved December file adds an editorial explanation of the opposite moves in the median and fixed mean. A missed close needs editorial review. Never assign later observations to an earlier month.
5. Reproduce the raw counts with Python 3.12 and `pip install tiktoken==0.12.0 tokenizers==0.22.1` in an isolated environment, then `python public/research/tokenizers/measure.py`. The first run downloads public encoding files. No provider credentials are used. Compare the resulting CSV to the committed data. Run `node scripts/workload-study.mjs` to regenerate the modeled December CSV from the exact archived observation. Preserve published input samples and scenarios when preparing a new study.
6. Run `node public/research/benchmark.mjs` offline to inspect the 40 prompts and expected answers. `--estimate 3 provider/model ...` prices a run from public rates without a key. A billable run needs an approved budget and a capped `OPENROUTER_API_KEY` in the local shell: `--execute 3 20 provider/model ...` runs three repetitions and refuses any call that could pass $20. Forty to eighty calls per model per repetition, no generated code execution. List cheap models first. Capture stdout as private JSON Lines. Record the run date and provider routing, inspect discrepancies and reconcile reported usage with invoices. Reasoning is a subset of completion usage. A failed transport stops the run. Discard incomplete comparisons.
7. Guide text can hold live tables: `{{rates | slug, slug}}`, `{{cost input=2000 output=300 requests=1000 | slug}}` and `{{bars ...}}`. `src/lib/live-blocks.ts` documents the options. Dollar figures in the surrounding prose do not update, so give them a date. Recount the word study with `node public/research/words/measure.mjs`.
8. Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` and `npm run check:site`. Use the local Wrangler preview for header and redirect checks. Review disabled optional services and content readability with consent unavailable.

## Distribution after release

Verify the canonical pages and files on the live domain before sharing. Use only invited submissions or community threads where self-authored research is welcome. Disclose affiliation, lead with the reproducible example and answer follow-ups in the same place. Avoid bulk pitching, link exchanges and repeated submissions.

- For the [Latent Space newsletter](https://latent.space/) or [Simon Willison's pricing coverage](https://simonwillison.net/tags/llm-pricing/), offer the paired invoice and measurement script. A short developer article on DEV Community could show the two serializations side by side.
- For [LiteLLM's pricing registry](https://github.com/BerriAI/litellm/blob/main/model_prices_and_context_window.json) and Models.dev, contribute a minimal test or documented correction only if a discrepancy is reproducible in the project's current version. Cite the vendor, omit promotional links.
- For a requested briefing on AI unit economics, [Julie Bort at TechCrunch](https://techcrunch.com/2026/03/02/stripe-wants-to-turn-your-ai-costs-into-a-profit-center/) has covered passing inference costs to customers. Offer the fixed basket, dates and downloadable series. Wait for more months before discussing long-run changes.

### Draft for an engineering newsletter

We measured the same invoice twice with three tokenizers. Removing indentation and line breaks cut 38–40% of its tokens without changing the fields. Two other samples were both 262 characters, yet GPT-4o mini counted 62 tokens in one and 102 in the other. We published [the text, local script and all 27 counts](https://tokenrate.dev/blog/fundamentals/tokenizer-comparison) so readers can rerun this on their own payloads.

### Draft for a developer discussion

I work on TokenRate. Our December 24 OpenRouter snapshot puts Flash 1214 and Llama 3.1 8B at the same cost for a 6,000-token prompt and 600 billed output tokens. Above that, Llama’s lower output rate wins at equal usage. We published [the calculation and five example workloads](https://tokenrate.dev/blog/comparisons/workload-cost-benchmarks). These are modeled prices. How often do retries change the cheaper option in your application?

### Draft for a requested press briefing

From December 18 to 24, our median quote for 10,000 general calls fell from $11 to $10.50. On five unchanged model revisions the mean rose 0.24%. Only DeepSeek V4 Pro changed price in that basket. The [baseline](https://tokenrate.dev/blog/comparisons/ai-price-report-2026-12) and [daily CSV](https://tokenrate.dev/price-index.csv) show why those two measures can move apart. This is one week of routed quotes, too short to infer a monthly trend.
