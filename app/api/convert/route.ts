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

            text = await extractTextFromPDF(buffer);
            text = text.replace(/\s+/g, ' ').trim();

            console.log(`✓ Extracted ${text.length} characters`);

        } catch (parseError: any) {
            console.error('PDF parsing failed:', parseError);
            return NextResponse.json({
                error: `PDF parsing failed: ${parseError.message}`
            }, { status: 400 });
        }

        if (!text || text.length === 0) {
            return NextResponse.json({ error: 'No text found in PDF' }, { status: 400 });
        }

        // 2. Generate audio using gTTS (Google TTS - free)
        console.log('Generating audio with gTTS...');

        const gtts = require('gtts');
        const tempFilePath = path.join(os.tmpdir(), `audio-${Date.now()}.mp3`);

        try {
            const tts = new gtts(text, 'en');

            await new Promise<void>((resolve, reject) => {
                tts.save(tempFilePath, (err: any) => {
                    if (err) reject(err);
                    else resolve();
                });
            });

            const audioBuffer = fs.readFileSync(tempFilePath);
            fs.unlinkSync(tempFilePath);

            console.log(`✓ Generated ${(audioBuffer.length / 1024).toFixed(0)}KB audio`);

            // 3. Upload to Cloudinary
            const uploadResult: any = await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { resource_type: 'video', folder: 'audiobooks' },
                    (error, result) => {
                        if (error) reject(error);
                        else resolve(result);
                    }
                );
                const stream = Readable.from(audioBuffer);
                stream.pipe(uploadStream);
            });

            // 4. Save to database
            await dbConnect();

            const { clerkClient } = await import('@clerk/nextjs/server');
            const client = await clerkClient();
            const clerkUser = await client.users.getUser(userId);
            const userEmail = clerkUser.emailAddresses[0]?.emailAddress || 'user@example.com';

            await User.findOneAndUpdate(
                { clerkId: userId },
                {
                    $setOnInsert: {
                        email: userEmail,
                        clerkId: userId
                    }
                },
                { upsert: true, new: true }
            );

            const audiobook = await Audiobook.create({
                title: file.name.replace('.pdf', ''),
                cloudinaryUrl: uploadResult.secure_url,
                userId: userId,
                duration: uploadResult.duration || 0,
            });

            console.log(`✓ Success! Audiobook ID: ${audiobook._id}`);

            return NextResponse.json({
                success: true,
                audiobookId: audiobook._id,
                duration: uploadResult.duration
            });

        } catch (ttsError: any) {
            console.error('gTTS failed:', ttsError);
            if (fs.existsSync(tempFilePath)) {
                fs.unlinkSync(tempFilePath);
            }
            return NextResponse.json({
                error: `Audio generation failed: ${ttsError.message}`
            }, { status: 500 });
        }

    } catch (error: any) {
        console.error('Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
