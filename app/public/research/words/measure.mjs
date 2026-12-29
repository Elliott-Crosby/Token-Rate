// How many tokens are in 1,000 words? Node 22+. First run: npm install gpt-tokenizer@4.1.2
// Usage: node measure.mjs > counts.csv
// Takes ten consecutive 1,000-word passages from the middle of each text, joined by single spaces,
// and counts them with o200k_base, the tokenizer used by GPT-4o.
import { countTokens } from 'gpt-tokenizer/encoding/o200k_base'

const gutenberg = id => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`
export const texts = [
  ['Novel', 'English', 'Pride and Prejudice', gutenberg(1342)],
  ['Detective stories', 'English', 'The Adventures of Sherlock Holmes', gutenberg(1661)],
  ['Science', 'English', 'On the Origin of Species', gutenberg(1228)],
  ['Spanish novel', 'Spanish', 'Don Quijote', gutenberg(2000)],
  ['French novel', 'French', 'Les Misérables I', gutenberg(17489)],
  ['German play', 'German', 'Faust', gutenberg(2229)],
]
export function passages(raw, count = 10, size = 1000) {
  const body = raw.replace(/^[\s\S]*?\*\*\* ?START OF[^\n]*\n/, '').replace(/\*\*\* ?END OF[\s\S]*$/, '')
  const words = body.split(/\s+/).filter(Boolean)
  if (words.length < count * size) throw Error('Text too short: ' + words.length)
  const start = Math.floor((words.length - count * size) / 2)
  return Array.from({ length: count }, (_, i) => words.slice(start + i * size, start + (i + 1) * size).join(' '))
}
const rows = await Promise.all(texts.map(async ([kind, language, title, url]) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
  if (!response.ok) throw Error(url + ' ' + response.status)
  return passages(await response.text()).map((text, i) =>
    [kind, language, title, i + 1, 1000, Array.from(text).length, countTokens(text)].join(','))
}))
console.log(['kind,language,title,passage,words,characters,tokens', ...rows.flat()].join('\n'))
