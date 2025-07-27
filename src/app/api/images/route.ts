import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { images } from '@/db/schema';
import { desc, eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    let whereCondition = eq(images.userId, session.user.id);
    
    if (type) {
      whereCondition = and(
        eq(images.userId, session.user.id),
        eq(images.imageType, type as 'regular' | 'sticker')
      );
    }

    const userImages = await db.select().from(images)
      .where(whereCondition)
      .orderBy(desc(images.createdAt));
    
    return NextResponse.json(userImages);
  } catch (error) {
    console.error('Error fetching images:', error);
    return NextResponse.json(
      { error: 'Failed to fetch images' },
      { status: 500 }
    );
  }
}