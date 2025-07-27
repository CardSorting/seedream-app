import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { products, vendors, images } from '@/db/schema';
import { eq, desc, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const vendorId = searchParams.get('vendorId');
    const featured = searchParams.get('featured');

    let whereCondition;
    
    if (vendorId) {
      whereCondition = eq(products.vendorId, vendorId);
    } else if (featured === 'true') {
      whereCondition = and(eq(products.isActive, true), eq(products.featured, true));
    } else {
      whereCondition = eq(products.isActive, true);
    }

    const productList = await db
      .select({
        product: products,
        vendor: {
          id: vendors.id,
          businessName: vendors.businessName,
          logoUrl: vendors.logoUrl,
        },
        image: {
          id: images.id,
          localPath: images.localPath,
          originalPrompt: images.originalPrompt,
        }
      })
      .from(products)
      .leftJoin(vendors, eq(products.vendorId, vendors.id))
      .leftJoin(images, eq(products.imageId, images.id))
      .where(whereCondition)
      .orderBy(desc(products.createdAt));

    return NextResponse.json(productList);
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check if user is a vendor
    const [vendor] = await db.select().from(vendors)
      .where(eq(vendors.userId, session.user.id))
      .limit(1);

    if (!vendor) {
      return NextResponse.json(
        { error: 'Vendor profile required' },
        { status: 403 }
      );
    }

    if (vendor.status !== 'approved') {
      return NextResponse.json(
        { error: 'Vendor account must be approved to list products' },
        { status: 403 }
      );
    }

    const {
      imageId,
      title,
      description,
      price,
      dimensions,
      material,
      tags
    } = await request.json();

    if (!imageId || !title || !price) {
      return NextResponse.json(
        { error: 'Required fields missing' },
        { status: 400 }
      );
    }

    // Verify image belongs to the user
    const [image] = await db.select().from(images)
      .where(and(eq(images.id, imageId), eq(images.userId, session.user.id)))
      .limit(1);

    if (!image) {
      return NextResponse.json(
        { error: 'Image not found or not owned by user' },
        { status: 404 }
      );
    }

    const [product] = await db.insert(products).values({
      vendorId: vendor.id,
      imageId,
      title,
      description,
      price: parseFloat(price),
      dimensions,
      material: material || 'vinyl',
      tags: tags ? JSON.stringify(tags) : null,
    }).returning();

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}