import { Logo } from '@/components/logo';

import { LoginForm } from './auth/login/login-form';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-stone-50 to-amber-50/30 dark:from-stone-900 dark:to-stone-900">
      <div className="w-full max-w-md px-6">
        {/* Logo and branding */}
        <div className="mb-8 flex flex-col items-center">
          <Logo variant="stacked" theme="auto" width={120} />
          <h1 className="logo-wordmark mt-6 text-sm text-stone-700 dark:text-stone-300">
            Logotheca
          </h1>
          <p className="mt-2 text-center text-sm text-stone-600 dark:text-stone-400">
            Your personal library of reading recommendations
          </p>
        </div>

        {/* Login card */}
        <div className="brand-card overflow-hidden p-8">
          <h2 className="mb-2 text-center text-2xl font-semibold text-stone-800 dark:text-stone-100">
            Welcome back
          </h2>
          <p className="mb-6 text-center text-sm text-stone-600 dark:text-stone-400">
            Sign in with your AT Protocol account to continue
          </p>

          <LoginForm />
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-stone-500 dark:text-stone-500">
          <p>
            Logotheca is an AT Protocol-native application.
            <br />
            Your data stays on your Personal Data Server.
          </p>
        </div>
      </div>
    </div>
  );
}
