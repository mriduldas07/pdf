import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAudiobook extends Document {
    title: string;
    cloudinaryUrl: string;
    userId: string; // Clerk ID
    duration: number; // in seconds
    createdAt: Date;
}

const AudiobookSchema: Schema = new Schema({
    title: { type: String, required: true },
    cloudinaryUrl: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    duration: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
});

const Audiobook: Model<IAudiobook> = mongoose.models.Audiobook || mongoose.model<IAudiobook>('Audiobook', AudiobookSchema);

export default Audiobook;
