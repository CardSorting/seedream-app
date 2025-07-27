import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { vendors, orders, orderItems, products, images, users } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Get vendor profile
    const [vendor] = await db.select().from(vendors)
      .where(eq(vendors.userId, session.user.id))
      .limit(1);

    if (!vendor) {
      return NextResponse.json(
        { error: 'Vendor profile not found' },
        { status: 404 }
      );
    }

    // Get vendor's order items with order details
    const vendorOrders = await db
      .select({
        orderItem: orderItems,
        order: orders,
        product: products,
        image: {
          localPath: images.localPath,
          originalPrompt: images.originalPrompt,
        },
        customer: {
          name: users.name,
          email: users.email,
        }
      })
      .from(orderItems)
      .leftJoin(orders, eq(orderItems.orderId, orders.id))
      .leftJoin(products, eq(orderItems.productId, products.id))
      .leftJoin(images, eq(products.imageId, images.id))
      .leftJoin(users, eq(orders.userId, users.id))
      .where(eq(orderItems.vendorId, vendor.id))
      .orderBy(desc(orders.createdAt));

    return NextResponse.json(vendorOrders);
  } catch (error) {
    console.error('Error fetching vendor orders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch vendor orders' },
      { status: 500 }
    );
  }
}