import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import OptionalServices from '@/components/OptionalServices'
import './globals.css'
import ThemeProvider from '@/components/ThemeProvider'
import Nav from '@/components/Nav'
import Footer from '@/components/Footer'
import JsonLd, { siteSchemas } from '@/components/JsonLd'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  metadataBase: new URL('https://tokenrate.dev'),
  title: {
    default: 'TokenRate — AI Token Calculator, OpenRouter Prices',
    template: '%s | TokenRate',
  },
  description:
    'Free AI token calculator with OpenRouter prices. Convert between money, tokens, and characters across model listings — and estimate API costs. No sign-up.',
  keywords: [
    'AI token calculator',
    'AI pricing comparison',
    'AI pricing updated daily',
    'current LLM pricing',
    'Claude Opus 4.8 pricing',
    'GPT-5 pricing',
    'Gemini pricing',
    'tokens to dollars',
    'AI API cost',
    'LLM pricing',
    'tokens per dollar',
  ],
  authors: [{ name: 'Elliott Crosby', url: 'https://tokenrate.dev/about#author' }],
  creator: 'Elliott Crosby',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://tokenrate.dev',
    siteName: 'TokenRate',
    title: 'AI Token Calculator — OpenRouter Prices | TokenRate',
    description:
      'Free AI token calculator with OpenRouter prices. Convert tokens to dollars and compare AI cost across model listings — instantly.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Token Calculator — OpenRouter Prices | TokenRate',
    description: 'Free AI token calculator with OpenRouter prices. Convert tokens to dollars and compare AI cost across model listings.',
  },
  robots: { index: true, follow: true },
  alternates: { canonical: 'https://tokenrate.dev' },
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
    : undefined,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Anti-FOUC: apply dark class before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('theme');var p=window.matchMedia('(prefers-color-scheme: dark)').matches;if(s==='dark'||(s===null&&p)){document.documentElement.classList.add('dark')}}catch(e){}})()`,
          }}
        />
      </head>
      <body className="antialiased">
        {siteSchemas().map((s, i) => (
          <JsonLd key={i} data={s} />
        ))}
        <ThemeProvider>
          <Nav />
          <main>{children}</main>
          <Footer />
          <OptionalServices />
        </ThemeProvider>
      </body>
    </html>
  )
}
