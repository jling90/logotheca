import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Logotheca',
  description: 'An AT Protocol-native reading recommendation app',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
