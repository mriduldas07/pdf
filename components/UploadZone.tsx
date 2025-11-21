'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone'; // Need to install react-dropzone or just use standard events. 
// I'll use standard events to avoid extra deps if possible, but react-dropzone is standard. 
// Plan said "Drag and drop interface". I'll use standard HTML5 dnd for simplicity or ask to install react-dropzone.
// I'll use standard events.

import { UploadCloud, FileText, Loader2, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function UploadZone() {
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const onDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const onDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const processFile = async (file: File) => {
        if (file.type !== 'application/pdf') {
            setError('Only PDF files are supported.');
            return;
        }
        if (file.size > 10 * 1024 * 1024) { // 10MB limit
            setError('File size must be less than 10MB.');
            return;
        }

        setError(null);
        setIsUploading(true);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/convert', {
                method: 'POST',
                body: formData,
            });

            if (!res.ok) {
                let errorMessage = 'Conversion failed';
                const responseText = await res.text();
                try {
                    const data = JSON.parse(responseText);
                    errorMessage = data.error || errorMessage;
                } catch (jsonError) {
                    // If response is not JSON (e.g. 500 HTML page), use status text
                    console.error('Non-JSON response:', responseText);
                    errorMessage = `Server Error (${res.status}): ${res.statusText}`;
                }
                throw new Error(errorMessage);
            }

            // Success - redirect to library or show success
            router.push('/library');
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsUploading(false);
        }
    };

    const onDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processFile(files[0]);
        }
    }, []);

    const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            processFile(e.target.files[0]);
        }
    };

    return (
        <div className="w-full max-w-2xl mx-auto">
            <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`
          mech-panel p-6 md:p-12 rounded-lg text-center transition-all duration-300
          ${isDragging ? 'border-[var(--mech-accent)] bg-[rgba(6,182,212,0.1)]' : 'border-dashed mech-border-dashed'}
          ${isUploading ? 'opacity-50 pointer-events-none' : ''}
        `}
            >
                <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    accept="application/pdf"
                    onChange={onFileSelect}
                    disabled={isUploading}
                />

                <div className="flex flex-col items-center gap-4">
                    {isUploading ? (
                        <Loader2 className="w-16 h-16 text-[var(--mech-accent)] animate-spin" />
                    ) : (
                        <UploadCloud className={`w-16 h-16 ${isDragging ? 'text-[var(--mech-accent)]' : 'text-[var(--mech-text-dim)]'}`} />
                    )}

                    <h3 className="text-2xl font-bold uppercase tracking-widest">
                        {isUploading ? 'Processing Data...' : 'Initiate Upload'}
                    </h3>

                    <p className="text-[var(--mech-text-dim)] max-w-md mx-auto">
                        {isUploading
                            ? 'Extracting text and synthesizing audio. This may take a moment.'
                            : 'Drag and drop your PDF directive here, or click to access file system.'}
                    </p>

                    {!isUploading && (
                        <label
                            htmlFor="file-upload"
                            className="mech-btn mt-4 inline-block"
                        >
                            Select File
                        </label>
                    )}

                    {error && (
                        <div className="mt-6 p-3 bg-red-900/20 border border-red-500/50 text-red-400 flex items-center gap-2 text-sm">
                            <AlertCircle className="w-4 h-4" />
                            {error}
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-4 flex justify-between text-xs text-[var(--mech-text-dim)] font-mono uppercase">
                <span>System Status: Online</span>
                <span>Max Load: 10MB</span>
            </div>
        </div>
    );
}
