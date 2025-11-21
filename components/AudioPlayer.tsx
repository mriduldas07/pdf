'use client';

import { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, SkipBack, SkipForward } from 'lucide-react';

interface AudioPlayerProps {
    src: string;
    title: string;
    autoPlay?: boolean;
}

export default function AudioPlayer({ src, title, autoPlay = false }: AudioPlayerProps) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [duration, setDuration] = useState(0);

    useEffect(() => {
        if (autoPlay && audioRef.current) {
            audioRef.current.play().catch(() => {
                // Autoplay might be blocked
            });
        }
    }, [autoPlay]);

    const togglePlay = () => {
        if (audioRef.current) {
            if (isPlaying) {
                audioRef.current.pause();
            } else {
                audioRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const handleTimeUpdate = () => {
        if (audioRef.current) {
            const current = audioRef.current.currentTime;
            const total = audioRef.current.duration;
            setProgress((current / total) * 100);
        }
    };

    const handleLoadedMetadata = () => {
        if (audioRef.current) {
            setDuration(audioRef.current.duration);
        }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (audioRef.current) {
            const seekTime = (parseFloat(e.target.value) / 100) * audioRef.current.duration;
            audioRef.current.currentTime = seekTime;
            setProgress(parseFloat(e.target.value));
        }
    };

    const toggleMute = () => {
        if (audioRef.current) {
            audioRef.current.muted = !isMuted;
            setIsMuted(!isMuted);
        }
    };

    const formatTime = (time: number) => {
        if (isNaN(time)) return "00:00";
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    return (
        <div className="fixed bottom-0 left-0 w-full bg-[var(--mech-surface)] border-t border-[var(--mech-border)] p-4 z-50 shadow-[0_-5px_20px_rgba(0,0,0,0.5)]">
            {/* Hidden Audio Element */}
            <audio
                ref={audioRef}
                src={src}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={() => setIsPlaying(false)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                controlsList="nodownload" // Basic prevention
                className="hidden"
            />

            <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-4 md:gap-6">
                {/* Info */}
                <div className="w-full md:w-48 truncate text-center md:text-left">
                    <div className="text-xs text-[var(--mech-accent)] uppercase tracking-wider mb-1">Now Playing</div>
                    <div className="font-bold text-sm truncate" title={title}>{title}</div>
                </div>

                {/* Controls */}
                <div className="flex-1 flex flex-col gap-2 w-full">
                    <div className="flex items-center justify-center gap-4">
                        <button className="text-[var(--mech-text-dim)] hover:text-[var(--mech-text-main)] transition-colors">
                            <SkipBack className="w-5 h-5" onClick={() => { if (audioRef.current) audioRef.current.currentTime -= 10; }} />
                        </button>

                        <button
                            onClick={togglePlay}
                            className="w-10 h-10 rounded-full bg-[var(--mech-accent)] text-[var(--mech-bg)] flex items-center justify-center hover:shadow-[0_0_15px_var(--mech-accent-glow)] transition-all"
                        >
                            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-1" />}
                        </button>

                        <button className="text-[var(--mech-text-dim)] hover:text-[var(--mech-text-main)] transition-colors">
                            <SkipForward className="w-5 h-5" onClick={() => { if (audioRef.current) audioRef.current.currentTime += 10; }} />
                        </button>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-mono text-[var(--mech-text-dim)]">
                        <span>{formatTime(audioRef.current?.currentTime || 0)}</span>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={progress || 0}
                            onChange={handleSeek}
                            className="flex-1 h-1 bg-[var(--mech-border)] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-[var(--mech-accent)] [&::-webkit-slider-thumb]:rounded-full"
                        />
                        <span>{formatTime(duration)}</span>
                    </div>
                </div>

                {/* Volume - Hidden on mobile to save space */}
                <div className="hidden md:flex items-center gap-2 w-32">
                    <button onClick={toggleMute} className="text-[var(--mech-text-dim)] hover:text-[var(--mech-text-main)]">
                        {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                    </button>
                    <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={isMuted ? 0 : volume}
                        onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setVolume(val);
                            if (audioRef.current) audioRef.current.volume = val;
                            setIsMuted(val === 0);
                        }}
                        className="flex-1 h-1 bg-[var(--mech-border)] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-[var(--mech-text-dim)] [&::-webkit-slider-thumb]:rounded-full"
                    />
                </div>
            </div>
        </div>
    );
}
