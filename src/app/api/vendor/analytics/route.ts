import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { vendors, orderItems, products } from '@/db/schema';
import { eq, sum, count, sql } from 'drizzle-orm';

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

    // Get total sales and revenue
    const [salesData] = await db
      .select({
        totalOrders: count(orderItems.id),
        totalRevenue: sum(orderItems.vendorPayout),
        totalItemsSold: sum(orderItems.quantity),
      })
      .from(orderItems)
      .where(eq(orderItems.vendorId, vendor.id));

    // Get product count
    const [productData] = await db
      .select({
        totalProducts: count(products.id),
        activeProducts: sql<number>`SUM(CASE WHEN ${products.isActive} = 1 THEN 1 ELSE 0 END)`,
      })
      .from(products)
      .where(eq(products.vendorId, vendor.id));

    // Get top-selling products
    const topProducts = await db
      .select({
        product: products,
        totalSold: sum(orderItems.quantity),
        totalRevenue: sum(orderItems.vendorPayout),
      })
      .from(products)
      .leftJoin(orderItems, eq(products.id, orderItems.productId))
      .where(eq(products.vendorId, vendor.id))
      .groupBy(products.id)
      .orderBy(sql`${sum(orderItems.quantity)} DESC`)
      .limit(5);

    // Get recent sales (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [recentSales] = await db
      .select({
        recentOrders: count(orderItems.id),
        recentRevenue: sum(orderItems.vendorPayout),
      })
      .from(orderItems)
      .where(
        sql`${orderItems.vendorId} = ${vendor.id} AND ${orderItems.createdAt} >= ${thirtyDaysAgo.toISOString()}`
      );

    return NextResponse.json({
      overview: {
        totalOrders: salesData.totalOrders || 0,
        totalRevenue: Number(salesData.totalRevenue) || 0,
        totalItemsSold: Number(salesData.totalItemsSold) || 0,
        totalProducts: productData.totalProducts || 0,
        activeProducts: Number(productData.activeProducts) || 0,
        commissionRate: vendor.commissionRate,
      },
      recent: {
        recentOrders: recentSales.recentOrders || 0,
        recentRevenue: Number(recentSales.recentRevenue) || 0,
      },
      topProducts: topProducts.map(item => ({
        ...item.product,
        totalSold: Number(item.totalSold) || 0,
        totalRevenue: Number(item.totalRevenue) || 0,
      })),
    });
  } catch (error) {
    console.error('Error fetching vendor analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch vendor analytics' },
      { status: 500 }
    );
  }
}