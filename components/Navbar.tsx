'use client';

import { useState } from 'react';
import Link from 'next/link';
import { UserButton, SignedIn, SignedOut, SignInButton } from '@clerk/nextjs';
import { Cpu, Menu, X } from 'lucide-react';

export default function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <nav className="w-full border-b border-[var(--mech-border)] bg-[var(--mech-surface)] sticky top-0 z-50">
            <div className="h-16 flex items-center justify-between px-6">
                <div className="flex items-center gap-3">
                    <Cpu className="text-[var(--mech-accent)] w-6 h-6" />
                    <Link href="/" className="text-xl font-bold tracking-wider uppercase text-[var(--mech-text-main)]">
                        Audio<span className="text-[var(--mech-accent)]">Mech</span>
                    </Link>
                </div>

                {/* Desktop Menu */}
                <div className="hidden md:flex items-center gap-6">
                    <SignedIn>
                        <Link href="/library" className="text-sm uppercase tracking-widest hover:text-[var(--mech-accent)] transition-colors">
                            Library
                        </Link>
                        <Link href="/create" className="text-sm uppercase tracking-widest hover:text-[var(--mech-accent)] transition-colors">
                            Convert
                        </Link>
                        <div className="mech-panel p-1 rounded-full border-none">
                            <UserButton
                                appearance={{
                                    elements: {
                                        avatarBox: "w-8 h-8"
                                    }
                                }}
                            />
                        </div>
                    </SignedIn>
                    <SignedOut>
                        <SignInButton mode="modal">
                            <button className="mech-btn text-xs">
                                Initialize Session
                            </button>
                        </SignInButton>
                    </SignedOut>
                </div>

                {/* Mobile Menu Button */}
                <button
                    className="md:hidden text-[var(--mech-text-main)]"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                    {isMenuOpen ? <X /> : <Menu />}
                </button>
            </div>

            {/* Mobile Menu Dropdown */}
            {isMenuOpen && (
                <div className="md:hidden border-t border-[var(--mech-border)] bg-[var(--mech-surface)] p-4 flex flex-col gap-4">
                    <SignedIn>
                        <Link
                            href="/library"
                            className="text-sm uppercase tracking-widest hover:text-[var(--mech-accent)] transition-colors py-2"
                            onClick={() => setIsMenuOpen(false)}
                        >
                            Library
                        </Link>
                        <Link
                            href="/create"
                            className="text-sm uppercase tracking-widest hover:text-[var(--mech-accent)] transition-colors py-2"
                            onClick={() => setIsMenuOpen(false)}
                        >
                            Convert
                        </Link>
                        <div className="flex items-center gap-2 py-2">
                            <span className="text-sm uppercase tracking-widest text-[var(--mech-text-dim)]">User:</span>
                            <UserButton />
                        </div>
                    </SignedIn>
                    <SignedOut>
                        <SignInButton mode="modal">
                            <button className="mech-btn text-xs w-full">
                                Initialize Session
                            </button>
                        </SignInButton>
                    </SignedOut>
                </div>
            )}
        </nav>
    );
}
