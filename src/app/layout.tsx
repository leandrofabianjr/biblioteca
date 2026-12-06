import type { Metadata } from 'next';

import { ThemeProvider } from '@/components/theme-provider';
import { AppRollbarProvider } from '@/components/rollbar-provider';

import { cn } from '@/lib/utils';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Biblioteca',
  description: 'Minha biblioteca.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <AppRollbarProvider>
      <html
        lang="pt-BR"
        suppressHydrationWarning
        className={cn('h-full', 'font-sans', inter.variable)}
      >
        <body className="min-h-full flex flex-col">
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            disableTransitionOnChange
            enableSystem
          >
            {children}
          </ThemeProvider>
        </body>
      </html>
    </AppRollbarProvider>
  );
}
