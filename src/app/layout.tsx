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

export const metadata: Metadata = {
  title: 'Academia Nexa IA — IA Generativa y Automatización Profesional',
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

