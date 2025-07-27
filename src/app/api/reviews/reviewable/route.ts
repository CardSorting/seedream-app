import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { reviews, products, users, orders, orderItems, images } from '@/db/schema';
import { eq, and, desc, isNull } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Get delivered order items that haven't been reviewed yet
    const reviewableItems = await db.select({
      orderItem: orderItems,
      product: products,
      order: {
        id: orders.id,
        orderNumber: orders.orderNumber,
        createdAt: orders.createdAt,
      },
      image: {
        localPath: images.localPath,
      },
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .innerJoin(products, eq(orderItems.productId, products.id))
    .innerJoin(images, eq(products.imageId, images.id))
    .leftJoin(reviews, and(
      eq(reviews.productId, orderItems.productId),
      eq(reviews.userId, session.user.id)
    ))
    .where(
      and(
        eq(orders.userId, session.user.id),
        eq(orders.status, 'delivered'),
        isNull(reviews.id) // No review exists
      )
    )
    .orderBy(desc(orders.createdAt));

    return NextResponse.json(reviewableItems);
  } catch (error) {
    console.error('Error fetching reviewable items:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviewable items' },
      { status: 500 }
    );
  }
}