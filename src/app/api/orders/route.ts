import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import { db } from '@/db';
import { carts, products, vendors, orders, orderItems, payments } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { paymentIntentId, shippingAddress, billingAddress } = await request.json();

    if (!paymentIntentId || !shippingAddress) {
      return NextResponse.json(
        { error: 'Payment intent ID and shipping address required' },
        { status: 400 }
      );
    }

    // Verify payment intent with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    if (paymentIntent.status !== 'succeeded') {
      return NextResponse.json(
        { error: 'Payment not completed' },
        { status: 400 }
      );
    }

    // Get cart items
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

    const platformFee = subtotal * 0.05;
    const shippingCost = 5.99;
    const total = subtotal + platformFee + shippingCost;

    // Generate order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Create order
    const [order] = await db.insert(orders).values({
      userId: session.user.id,
      orderNumber,
      status: 'paid',
      subtotal,
      platformFee,
      shippingCost,
      total,
      paymentIntentId,
      shippingAddress: JSON.stringify(shippingAddress),
      billingAddress: billingAddress ? JSON.stringify(billingAddress) : null,
    }).returning();

    // Create order items
    for (const item of cartItems) {
      const vendorPayout = (item.product!.price * item.cart.quantity) * (1 - item.vendor!.commissionRate);
      
      await db.insert(orderItems).values({
        orderId: order.id,
        productId: item.product!.id,
        vendorId: item.vendor!.id,
        quantity: item.cart.quantity,
        unitPrice: item.product!.price,
        totalPrice: item.product!.price * item.cart.quantity,
        vendorPayout,
      });

      // Update product sales count
      await db.update(products)
        .set({ 
          sales: item.product!.sales + item.cart.quantity,
          updatedAt: new Date()
        })
        .where(eq(products.id, item.product!.id));
    }

    // Record payment
    await db.insert(payments).values({
      orderId: order.id,
      stripePaymentIntentId: paymentIntentId,
      amount: total,
      currency: 'usd',
      status: 'succeeded',
    });

    // Clear cart
    await db.delete(carts)
      .where(eq(carts.userId, session.user.id));

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      total: order.total,
    });

  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const userOrders = await db.select().from(orders)
      .where(eq(orders.userId, session.user.id))
      .orderBy(orders.createdAt);

    return NextResponse.json(userOrders);

  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}