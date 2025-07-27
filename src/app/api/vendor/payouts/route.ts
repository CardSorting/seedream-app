import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { vendors, vendorPayouts, orderItems } from '@/db/schema';
import { eq, sum, and, sql } from 'drizzle-orm';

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

    // Get vendor's payout history
    const payoutHistory = await db.select().from(vendorPayouts)
      .where(eq(vendorPayouts.vendorId, vendor.id))
      .orderBy(vendorPayouts.createdAt);

    // Get pending earnings (earnings not yet paid out)
    const [pendingEarnings] = await db
      .select({
        totalPending: sum(orderItems.vendorPayout),
      })
      .from(orderItems)
      .where(
        and(
          eq(orderItems.vendorId, vendor.id),
          sql`${orderItems.createdAt} > COALESCE((
            SELECT MAX(created_at) FROM vendor_payouts 
            WHERE vendor_id = ${vendor.id} AND status = 'paid'
          ), '1970-01-01')`
        )
      );

    // Get total lifetime earnings
    const [lifetimeEarnings] = await db
      .select({
        totalEarnings: sum(orderItems.vendorPayout),
      })
      .from(orderItems)
      .where(eq(orderItems.vendorId, vendor.id));

    return NextResponse.json({
      vendor: {
        businessName: vendor.businessName,
        commissionRate: vendor.commissionRate,
      },
      earnings: {
        pending: Number(pendingEarnings.totalPending) || 0,
        lifetime: Number(lifetimeEarnings.totalEarnings) || 0,
      },
      payouts: payoutHistory,
    });
  } catch (error) {
    console.error('Error fetching vendor payouts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payouts' },
      { status: 500 }
    );
  }
}