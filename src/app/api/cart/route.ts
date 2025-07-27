import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { db } from '@/db';
import { carts, products, vendors, images } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const cartItems = await db
      .select({
        cart: carts,
        product: products,
        vendor: {
          id: vendors.id,
          businessName: vendors.businessName,
        },
        image: {
          localPath: images.localPath,
        }
      })
      .from(carts)
      .leftJoin(products, eq(carts.productId, products.id))
      .leftJoin(vendors, eq(products.vendorId, vendors.id))
      .leftJoin(images, eq(products.imageId, images.id))
      .where(eq(carts.userId, session.user.id));

    return NextResponse.json(cartItems);
  } catch (error) {
    console.error('Error fetching cart:', error);
    return NextResponse.json(
      { error: 'Failed to fetch cart' },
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

    const { productId, quantity = 1 } = await request.json();

    if (!productId) {
      return NextResponse.json(
        { error: 'Product ID required' },
        { status: 400 }
      );
    }

    // Check if product exists and is active
    const [product] = await db.select().from(products)
      .where(and(eq(products.id, productId), eq(products.isActive, true)))
      .limit(1);

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found or inactive' },
        { status: 404 }
      );
    }

    // Check if item already exists in cart
    const [existingCartItem] = await db.select().from(carts)
      .where(and(eq(carts.userId, session.user.id), eq(carts.productId, productId)))
      .limit(1);

    if (existingCartItem) {
      // Update quantity
      const [updatedItem] = await db.update(carts)
        .set({ quantity: existingCartItem.quantity + quantity })
        .where(eq(carts.id, existingCartItem.id))
        .returning();
      
      return NextResponse.json(updatedItem);
    } else {
      // Add new item to cart
      const [cartItem] = await db.insert(carts).values({
        userId: session.user.id,
        productId,
        quantity,
      }).returning();

      return NextResponse.json(cartItem);
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    return NextResponse.json(
      { error: 'Failed to add to cart' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Clear entire cart
    await db.delete(carts)
      .where(eq(carts.userId, session.user.id));

    return NextResponse.json({ message: 'Cart cleared' });
  } catch (error) {
    console.error('Error clearing cart:', error);
    return NextResponse.json(
      { error: 'Failed to clear cart' },
      { status: 500 }
    );
  }
}