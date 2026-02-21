import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/layout/Providers';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'SmartInvoice – Nigeria\'s #1 Business Invoicing Platform',
  description: 'Create professional invoices, collect payments faster, automate reminders, and track expenses. Built for Nigerian freelancers, agencies, and SMEs.',
  keywords: 'invoicing Nigeria, invoice app Nigeria, business invoicing, payment collection Nigeria, SME software Nigeria',
  openGraph: {
    title: 'SmartInvoice – Get Paid Faster',
    description: 'Professional invoicing for Nigerian businesses',
    url: 'https://smartinvoice.ng',
    siteName: 'SmartInvoice',
    locale: 'en_NG',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
