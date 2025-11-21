import UploadZone from '@/components/UploadZone';
import { SignedIn, SignedOut, SignInButton } from '@clerk/nextjs';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] gap-8">
      <div className="text-center space-y-4">
        <h1 className="text-5xl font-bold tracking-tighter uppercase">
          Audio<span className="text-[var(--mech-accent)]">Mech</span>
        </h1>
        <p className="text-[var(--mech-text-dim)] max-w-lg mx-auto">
          Advanced PDF to Audio conversion system.
          Upload your directives and receive mechanical audio output.
        </p>
      </div>

      <SignedIn>
        <UploadZone />
      </SignedIn>

      <SignedOut>
        <div className="mech-panel p-8 text-center max-w-md">
          <p className="mb-6 text-[var(--mech-text-dim)]">Authentication required for system access.</p>
          <SignInButton mode="modal">
            <button className="mech-btn w-full">
              Initialize Session
            </button>
          </SignInButton>
        </div>
      </SignedOut>
    </div>
  );
}
