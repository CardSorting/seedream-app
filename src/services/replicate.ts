import { writeFile } from "fs/promises";
import Replicate from "replicate";
import { db } from "@/db";
import { images } from "@/db/schema";
import { eq } from "drizzle-orm";
import path from "path";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN!,
});

export interface GenerateImageParams {
  prompt: string;
  userId?: string;
  imageType?: 'regular' | 'sticker';
  originalPrompt?: string;
}

export async function generateImage({ prompt, userId, imageType = 'regular', originalPrompt }: GenerateImageParams) {
  // Save initial record to database
  const [imageRecord] = await db.insert(images).values({
    prompt,
    originalPrompt: originalPrompt || prompt,
    userId,
    imageType,
    imageUrl: '',
    status: 'generating',
  }).returning();

  try {
    const input = { prompt };
    const output = await replicate.run("bytedance/seedream-3", { input });

    // Get the URL from the output
    const imageUrl = typeof output === 'object' && output && 'url' in output 
      ? (output as any).url() 
      : String(output);

    // Create local file path
    const fileName = `seedream_${imageRecord.id}_${Date.now()}.jpg`;
    const localPath = path.join(process.cwd(), 'public', 'generated', fileName);
    
    // Ensure directory exists
    await import('fs').then(fs => 
      fs.promises.mkdir(path.dirname(localPath), { recursive: true })
    );

    // Download and save the file
    await writeFile(localPath, output);

    // Update database record
    await db.update(images)
      .set({
        imageUrl,
        localPath: `/generated/${fileName}`,
        status: 'completed'
      })
      .where(eq(images.id, imageRecord.id));

    return {
      id: imageRecord.id,
      imageUrl,
      localPath: `/generated/${fileName}`,
      prompt
    };

  } catch (error) {
    // Update status to failed
    await db.update(images)
      .set({ status: 'failed' })
      .where(eq(images.id, imageRecord.id));
    
    throw error;
  }
}