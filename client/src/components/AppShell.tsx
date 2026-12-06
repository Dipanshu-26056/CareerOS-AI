import type { ReactNode } from 'react';
import { Navbar } from './Navbar';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F9]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      <footer className="border-t border-[#E2E5E9] bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            CareerOS AI — Early-career internship marketplace, role preparation, and evidence-backed
            skill records.
          </p>
          <p>
            Trust labels reflect recorded review steps, not placement guarantees. AI feedback is
            advisory only.
          </p>
        </div>
      </footer>
    </div>
  );
}
