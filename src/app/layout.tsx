import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import { CookieBanner } from '@/components/CookieBanner';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'Academia Nexa IA — IA Generativa y Automatización Profesional',
    template: '%s | Academia Nexa IA',
  },
  description:
    'Domina la Inteligencia Artificial aplicada desde cero hasta producción: 8 módulos prácticos, 16 manuales PDF, pago único de 29,99 € y diploma oficial verificable.',
  keywords: [
    'curso inteligencia artificial',
    'IA generativa',
    'prompt engineering',
    'automatización no-code',
    'ChatGPT',
    'Claude',
    'Gemini',
  ],
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: appUrl,
    siteName: 'Academia Nexa IA',
    title: 'Academia Nexa IA — IA Generativa y Automatización Profesional',
    description:
      '8 módulos en vídeo HD, 16 manuales PDF y diploma oficial verificable por un pago único de 29,99 € (IVA incluido).',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Academia Nexa IA — IA Generativa y Automatización Profesional',
    description:
      'Aprende ChatGPT, Claude, Gemini, RAG y automatización No-Code de cero a producción.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${playfair.variable}`}>
      <body className="bg-slate-50 text-slate-900 antialiased min-h-screen">
        <Providers>
          {children}
          <CookieBanner />
        </Providers>
      </body>
    </html>
  );
}
