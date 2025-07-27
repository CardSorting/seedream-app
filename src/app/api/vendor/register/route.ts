import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { vendors, users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const {
      businessName,
      description,
      contactEmail,
      phoneNumber,
      address,
      city,
      state,
      zipCode,
      country,
      website,
      taxId
    } = await request.json();

    if (!businessName || !contactEmail || !address || !city || !state || !zipCode || !country) {
      return NextResponse.json(
        { error: 'Required fields missing' },
        { status: 400 }
      );
    }

    // Check if user is already a vendor
    const existingVendor = await db.select().from(vendors)
      .where(eq(vendors.userId, session.user.id))
      .limit(1);

    if (existingVendor.length > 0) {
      return NextResponse.json(
        { error: 'User is already registered as a vendor' },
        { status: 400 }
      );
    }

    // Create vendor profile
    const [vendor] = await db.insert(vendors).values({
      userId: session.user.id,
      businessName,
      description,
      contactEmail,
      phoneNumber,
      address,
      city,
      state,
      zipCode,
      country,
      website,
      taxId,
      status: 'pending'
    }).returning();

    // Update user role to vendor
    await db.update(users)
      .set({ role: 'vendor' })
      .where(eq(users.id, session.user.id));

    return NextResponse.json({
      message: 'Vendor registration successful',
      vendor: {
        id: vendor.id,
        businessName: vendor.businessName,
        status: vendor.status
      }
    });

  } catch (error) {
    console.error('Error registering vendor:', error);
    return NextResponse.json(
      { error: 'Failed to register vendor' },
      { status: 500 }
    );
  }
}