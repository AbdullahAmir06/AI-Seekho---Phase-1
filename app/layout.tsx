import type {Metadata} from 'next';
import './globals.css';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'Aetheria Study Assistant',
  description: 'An iOS-style glassmorphic study assistant using local course materials and global search to help you learn.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={inter.variable}>
      <body suppressHydrationWarning className="antialiased font-sans">
        <AuthProvider>
          <div className="liquid-bg" />
          <div className="relative z-10 min-h-screen">
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
