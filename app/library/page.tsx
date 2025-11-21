'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { Play, Clock, Calendar } from 'lucide-react';
import AudioPlayer from '@/components/AudioPlayer';

interface Audiobook {
    _id: string;
    title: string;
    cloudinaryUrl: string;
    duration: number;
    createdAt: string;
}

export default function LibraryPage() {
    const { user, isLoaded } = useUser();
    const [audiobooks, setAudiobooks] = useState<Audiobook[]>([]);
    const [currentAudio, setCurrentAudio] = useState<Audiobook | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isLoaded && user) {
            fetchAudiobooks();
        }
    }, [isLoaded, user]);

    const fetchAudiobooks = async () => {
        try {
            const res = await fetch('/api/audiobooks');
            if (res.ok) {
                const data = await res.json();
                setAudiobooks(data);
            }
        } catch (error) {
            console.error('Failed to fetch audiobooks', error);
        } finally {
            setLoading(false);
        }
    };

    if (!isLoaded || loading) {
        return <div className="p-12 text-center text-[var(--mech-text-dim)]">Loading Database...</div>;
    }

    return (
        <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold uppercase tracking-widest mb-8 border-b border-[var(--mech-border)] pb-4">
                Data Archive
            </h1>

            {audiobooks.length === 0 ? (
                <div className="text-center py-20 opacity-50">
                    <p>No audio records found.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {audiobooks.map((book) => (
                        <div key={book._id} className="mech-panel p-6 rounded-lg hover:border-[var(--mech-accent)] transition-colors group">
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="font-bold truncate pr-4" title={book.title}>{book.title}</h3>
                                <div className="text-xs font-mono text-[var(--mech-text-dim)] px-2 py-1 border border-[var(--mech-border)] rounded">
                                    PDF
                                </div>
                            </div>

                            <div className="space-y-2 text-sm text-[var(--mech-text-dim)] mb-6 font-mono">
                                <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4" />
                                    <span>{Math.floor(book.duration)}s</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4" />
                                    <span>{new Date(book.createdAt).toLocaleDateString()}</span>
                                </div>
                            </div>

                            <button
                                onClick={() => setCurrentAudio(book)}
                                className="w-full mech-btn flex items-center justify-center gap-2 group-hover:bg-[var(--mech-accent)] group-hover:text-[var(--mech-bg)]"
                            >
                                <Play className="w-4 h-4" />
                                Playback
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {currentAudio && (
                <AudioPlayer
                    src={currentAudio.cloudinaryUrl}
                    title={currentAudio.title}
                    autoPlay={true}
                />
            )}
        </div>
    );
}
