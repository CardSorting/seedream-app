import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users, orders, orderItems, products, vendors, images } from '@/db/schema';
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

    // Check if user is admin
    const [user] = await db.select().from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);

    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    // Get all orders with customer and order items
    let whereCondition = undefined;
    if (status && status !== 'all') {
      whereCondition = eq(orders.status, status as any);
    }

    const allOrders = await db
      .select({
        order: orders,
        customer: {
          id: users.id,
          name: users.name,
          email: users.email,
        }
      })
      .from(orders)
      .leftJoin(users, eq(orders.userId, users.id))
      .where(whereCondition)
      .orderBy(desc(orders.createdAt));

    // Get order items for each order
    const ordersWithItems = await Promise.all(
      allOrders.map(async (orderData) => {
        const items = await db
          .select({
            orderItem: orderItems,
            product: products,
            vendor: {
              id: vendors.id,
              businessName: vendors.businessName,
            },
            image: {
              localPath: images.localPath,
            }
          })
          .from(orderItems)
          .leftJoin(products, eq(orderItems.productId, products.id))
          .leftJoin(vendors, eq(orderItems.vendorId, vendors.id))
          .leftJoin(images, eq(products.imageId, images.id))
          .where(eq(orderItems.orderId, orderData.order.id));

        return {
          ...orderData,
          items
        };
      })
    );

    return NextResponse.json(ordersWithItems);
  } catch (error) {
    console.error('Error fetching admin orders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}