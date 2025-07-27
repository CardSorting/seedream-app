import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { users, orders, orderItems, vendors, products } from '@/db/schema';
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

    // Get overall platform statistics
    const [orderStats] = await db
      .select({
        totalOrders: count(orders.id),
        totalRevenue: sum(orders.total),
        totalPlatformFees: sum(orders.platformFee),
      })
      .from(orders);

    const [vendorStats] = await db
      .select({
        totalVendors: count(vendors.id),
        approvedVendors: sql<number>`SUM(CASE WHEN ${vendors.status} = 'approved' THEN 1 ELSE 0 END)`,
        pendingVendors: sql<number>`SUM(CASE WHEN ${vendors.status} = 'pending' THEN 1 ELSE 0 END)`,
      })
      .from(vendors);

    const [productStats] = await db
      .select({
        totalProducts: count(products.id),
        activeProducts: sql<number>`SUM(CASE WHEN ${products.isActive} = 1 THEN 1 ELSE 0 END)`,
      })
      .from(products);

    // Get orders by status
    const ordersByStatus = await db
      .select({
        status: orders.status,
        count: count(orders.id),
      })
      .from(orders)
      .groupBy(orders.status);

    // Get recent orders (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [recentStats] = await db
      .select({
        recentOrders: count(orders.id),
        recentRevenue: sum(orders.total),
      })
      .from(orders)
      .where(sql`${orders.createdAt} >= ${thirtyDaysAgo.toISOString()}`);

    // Get top vendors by revenue
    const topVendors = await db
      .select({
        vendor: vendors,
        totalRevenue: sum(orderItems.vendorPayout),
        totalOrders: count(orderItems.id),
      })
      .from(vendors)
      .leftJoin(orderItems, eq(vendors.id, orderItems.vendorId))
      .groupBy(vendors.id)
      .orderBy(sql`${sum(orderItems.vendorPayout)} DESC`)
      .limit(5);

    return NextResponse.json({
      overview: {
        totalOrders: Number(orderStats.totalOrders) || 0,
        totalRevenue: Number(orderStats.totalRevenue) || 0,
        totalPlatformFees: Number(orderStats.totalPlatformFees) || 0,
        totalVendors: Number(vendorStats.totalVendors) || 0,
        approvedVendors: Number(vendorStats.approvedVendors) || 0,
        pendingVendors: Number(vendorStats.pendingVendors) || 0,
        totalProducts: Number(productStats.totalProducts) || 0,
        activeProducts: Number(productStats.activeProducts) || 0,
      },
      recent: {
        recentOrders: Number(recentStats.recentOrders) || 0,
        recentRevenue: Number(recentStats.recentRevenue) || 0,
      },
      ordersByStatus: ordersByStatus.map(item => ({
        status: item.status,
        count: Number(item.count),
      })),
      topVendors: topVendors.map(item => ({
        ...item.vendor,
        totalRevenue: Number(item.totalRevenue) || 0,
        totalOrders: Number(item.totalOrders) || 0,
      })),
    });
  } catch (error) {
    console.error('Error fetching admin dashboard:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}