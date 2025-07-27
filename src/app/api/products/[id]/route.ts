import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { products, vendors, images } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const productId = params.id;

    const [product] = await db.select({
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
      },
    })
    .from(products)
    .innerJoin(vendors, eq(products.vendorId, vendors.id))
    .innerJoin(images, eq(products.imageId, images.id))
    .where(eq(products.id, productId))
    .limit(1);

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}