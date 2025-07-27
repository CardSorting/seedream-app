import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import { db } from '@/db';
import { carts, products, vendors } from '@/db/schema';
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

    const { shippingAddress } = await request.json();

    if (!shippingAddress) {
      return NextResponse.json(
        { error: 'Shipping address required' },
        { status: 400 }
      );
    }

    // Get cart items with product and vendor info
    const cartItems = await db
      .select({
        cart: carts,
        product: products,
        vendor: vendors,
      })
      .from(carts)
      .leftJoin(products, eq(carts.productId, products.id))
      .leftJoin(vendors, eq(products.vendorId, vendors.id))
      .where(eq(carts.userId, session.user.id));

    if (cartItems.length === 0) {
      return NextResponse.json(
        { error: 'Cart is empty' },
        { status: 400 }
      );
    }

    // Calculate totals
    const subtotal = cartItems.reduce((total, item) => {
      return total + (item.product!.price * item.cart.quantity);
    }, 0);

    const platformFee = subtotal * 0.05; // 5% platform fee
    const shippingCost = 5.99; // Flat shipping
    const totalAmount = subtotal + platformFee + shippingCost;

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100), // Stripe uses cents
      currency: 'usd',
      customer: undefined, // You can create/use Stripe customers here
      metadata: {
        userId: session.user.id,
        cartItemCount: cartItems.length.toString(),
        subtotal: subtotal.toFixed(2),
        platformFee: platformFee.toFixed(2),
        shippingCost: shippingCost.toFixed(2),
      },
      shipping: {
        name: shippingAddress.name,
        address: {
          line1: shippingAddress.address,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postal_code: shippingAddress.zipCode,
          country: shippingAddress.country || 'US',
        },
      },
    });

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: totalAmount,
    });

  } catch (error) {
    console.error('Error creating payment intent:', error);
    return NextResponse.json(
      { error: 'Failed to create payment intent' },
      { status: 500 }
    );
  }
}