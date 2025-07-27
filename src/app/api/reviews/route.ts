import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { reviews, products, users, orders, orderItems } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { productId, orderId, rating, title, comment } = await request.json();

    if (!productId || !orderId || !rating || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Product ID, order ID, and valid rating (1-5) are required' },
        { status: 400 }
      );
    }

    // Verify user purchased this product in this order
    const [orderItem] = await db.select()
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(
        and(
          eq(orderItems.orderId, orderId),
          eq(orderItems.productId, productId),
          eq(orders.userId, session.user.id),
          eq(orders.status, 'delivered') // Only delivered orders can be reviewed
        )
      )
      .limit(1);

    if (!orderItem) {
      return NextResponse.json(
        { error: 'You can only review products you have purchased and received' },
        { status: 403 }
      );
    }

    // Check if user already reviewed this product
    const [existingReview] = await db.select()
      .from(reviews)
      .where(
        and(
          eq(reviews.productId, productId),
          eq(reviews.userId, session.user.id)
        )
      )
      .limit(1);

    if (existingReview) {
      return NextResponse.json(
        { error: 'You have already reviewed this product' },
        { status: 400 }
      );
    }

    const newReview = await db.insert(reviews).values({
      productId,
      userId: session.user.id,
      orderId,
      rating,
      title: title || null,
      comment: comment || null,
      isVerifiedPurchase: true,
    }).returning();

    return NextResponse.json(newReview[0]);
  } catch (error) {
    console.error('Error creating review:', error);
    return NextResponse.json(
      { error: 'Failed to create review' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
    }

    const productReviews = await db.select({
      review: reviews,
      user: {
        name: users.name,
      },
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt));

    return NextResponse.json(productReviews);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}