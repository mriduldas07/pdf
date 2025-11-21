import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { v2 as cloudinary } from 'cloudinary';
import dbConnect from '@/lib/db';
import Audiobook from '@/models/Audiobook';
import User from '@/models/User';
import { Readable } from 'stream';
import fs from 'fs';
import path from 'path';
import os from 'os';
// @ts-ignore
const extractTextFromPDF = require('@/lib/pdfExtractor');

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await req.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // 1. Parse PDF
        let text = '';
        try {
            console.log('Parsing PDF...');
            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);

            if (buffer.length === 0) {
                throw new Error("Empty file buffer");
            }

            text = await extractTextFromPDF(buffer);

            // Clean up text
            text = text.replace(/\s+/g, ' ').trim();

            console.log('PDF Parsed successfully. Text length:', text.length);

            // LIMIT TEXT LENGTH to prevent timeouts (Edge TTS has limits and serverless functions time out)
            const MAX_CHARS = 1000; // Reduced to 1000 to prevent timeouts
            if (text.length > MAX_CHARS) {
                console.warn(`Text too long (${text.length} chars). Truncating to ${MAX_CHARS} chars for demo purposes.`);
                text = text.substring(0, MAX_CHARS);
                text += "... [Audio truncated due to length limits]";
            }

            if (text.length < 10) {
                console.warn("Extracted text is suspiciously short.");
            }

        } catch (parseError: any) {
            console.error('PDF Parsing failed:', parseError);
            return NextResponse.json({
                error: `PDF Parsing Failed: ${parseError.message}. Ensure the PDF contains selectable text (not scanned images).`
            }, { status: 400 });
        }

        if (!text || text.trim().length === 0) {
            return NextResponse.json({ error: 'Could not extract text from PDF' }, { status: 400 });
        }

        // 2. TTS Generation (Real)
        console.log('Starting TTS generation...');
        // @ts-ignore
        const { EdgeTTS } = require('node-edge-tts');

        const tts = new EdgeTTS({
            voice: 'en-US-ChristopherNeural',
            lang: 'en-US',
            outputFormat: 'audio-24khz-48kbitrate-mono-mp3'
        });

        // Create a temp file path
        const tempFilePath = path.join(os.tmpdir(), `audio-${Date.now()}.mp3`);

        // Generate audio to file
        await tts.ttsPromise(text, tempFilePath);

        // Read file to buffer
        const audioBuffer = fs.readFileSync(tempFilePath);

        // Clean up temp file
        fs.unlinkSync(tempFilePath);

        console.log('TTS generation successful, buffer size:', audioBuffer.length);

        // 3. Upload to Cloudinary
        console.log('Starting Cloudinary upload...');
        let uploadResult: any;
        try {
            uploadResult = await new Promise<any>((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { resource_type: 'video', folder: 'audiobooks' },
                    (error, result) => {
                        if (error) {
                            console.error('Cloudinary Upload Error:', error);
                            reject(error);
                        } else {
                            console.log('Cloudinary Upload Success:', result);
                            resolve(result);
                        }
                    }
                );

                const stream = Readable.from(audioBuffer);
                stream.pipe(uploadStream);
            });
        } catch (cloudError: any) {
            console.error('Cloudinary Blocked:', cloudError);
            return NextResponse.json({
                error: `Cloudinary Error: ${cloudError.message || 'Upload failed'}. Check your API keys and limits.`
            }, { status: cloudError.http_code || 500 });
        }

        // 4. Save to DB
        await dbConnect();

        await User.findOneAndUpdate(
            { clerkId: userId },
            {
                $setOnInsert: { email: 'user@example.com' } // Placeholder
            },
            { upsert: true, new: true }
        );

        const audiobook = await Audiobook.create({
            title: file.name.replace('.pdf', ''),
            cloudinaryUrl: uploadResult.secure_url,
            userId: userId,
            duration: uploadResult.duration || 0,
        });

        return NextResponse.json({ success: true, audiobookId: audiobook._id });

    } catch (error: any) {
        console.error('Conversion Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
