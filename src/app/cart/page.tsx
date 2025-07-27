'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import AuthButton from '@/components/AuthButton';

interface CartItem {
  cart: {
    id: string;
    quantity: number;
    createdAt: string;
  };
  product: {
    id: string;
    title: string;
    price: number;
    dimensions: string | null;
    material: string;
  };
  vendor: {
    id: string;
    businessName: string;
  };
  image: {
    localPath: string | null;
  };
}

export default function Cart() {
  const { data: session, status } = useSession();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (session) {
      fetchCart();
    }
  }, [session]);

  const fetchCart = async () => {
    try {
      const response = await fetch('/api/cart');
      if (response.ok) {
        const data = await response.json();
        setCartItems(data);
      }
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (cartId: string, quantity: number) => {
    try {
      const response = await fetch(`/api/cart/${cartId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity })
      });

      if (response.ok) {
        await fetchCart();
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const removeItem = async (cartId: string) => {
    try {
      const response = await fetch(`/api/cart/${cartId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        await fetchCart();
      }
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const clearCart = async () => {
    if (!confirm('Are you sure you want to clear your cart?')) return;

    try {
      const response = await fetch('/api/cart', {
        method: 'DELETE'
      });

      if (response.ok) {
        setCartItems([]);
      }
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.product.price * item.cart.quantity);
    }, 0);
  };

  const calculatePlatformFee = (subtotal: number) => {
    return subtotal * 0.05; // 5% platform fee for customers
  };

  const calculateShipping = () => {
    return cartItems.length > 0 ? 5.99 : 0; // Flat shipping rate
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const platformFee = calculatePlatformFee(subtotal);
    const shipping = calculateShipping();
    return subtotal + platformFee + shipping;
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Shopping Cart
          </h1>
          <p className="text-gray-600 mb-8">
            Please sign in to view your cart
          </p>
          <AuthButton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                Shopping Cart
              </h1>
              <p className="text-gray-600">
                Review your items before checkout
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/marketplace"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Continue Shopping
              </Link>
              <AuthButton />
            </div>
          </div>
        </header>

        {cartItems.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-gray-400 mb-4">
              <svg className="w-24 h-24 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2 4m2-4l2-4M7 13v6a2 2 0 002 2h6a2 2 0 002-2v-6" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-600 mb-2">Your cart is empty</h3>
            <p className="text-gray-500 mb-6">
              Start shopping to add some amazing stickers to your cart!
            </p>
            <Link
              href="/marketplace"
              className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-800">
                    Cart Items ({cartItems.length})
                  </h2>
                  <button
                    onClick={clearCart}
                    className="text-red-600 hover:text-red-700 text-sm"
                  >
                    Clear Cart
                  </button>
                </div>

                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div key={item.cart.id} className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg">
                      {item.image.localPath && (
                        <div className="w-20 h-20 relative bg-white rounded-lg overflow-hidden">
                          <Image
                            src={item.image.localPath}
                            alt={item.product.title}
                            fill
                            className="object-contain"
                          />
                        </div>
                      )}

                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800">{item.product.title}</h3>
                        <p className="text-sm text-gray-600">by {item.vendor.businessName}</p>
                        <p className="text-sm text-gray-500">
                          {item.product.material} • {item.product.dimensions}
                        </p>
                        <p className="text-lg font-bold text-green-600 mt-1">
                          ${item.product.price.toFixed(2)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.cart.id, Math.max(1, item.cart.quantity - 1))}
                          className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300"
                        >
                          -
                        </button>
                        <span className="w-12 text-center">{item.cart.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.cart.id, item.cart.quantity + 1)}
                          className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="font-semibold text-gray-800">
                          ${(item.product.price * item.cart.quantity).toFixed(2)}
                        </p>
                        <button
                          onClick={() => removeItem(item.cart.id)}
                          className="text-red-600 hover:text-red-700 text-sm mt-1"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-lg p-6 sticky top-8">
                <h2 className="text-xl font-semibold text-gray-800 mb-6">Order Summary</h2>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-semibold">${calculateSubtotal().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Platform Fee (5%)</span>
                    <span className="font-semibold">${calculatePlatformFee(calculateSubtotal()).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Shipping</span>
                    <span className="font-semibold">${calculateShipping().toFixed(2)}</span>
                  </div>
                  <div className="border-t pt-3">
                    <div className="flex justify-between">
                      <span className="text-lg font-semibold">Total</span>
                      <span className="text-lg font-bold text-green-600">${calculateTotal().toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors font-medium text-center block"
                >
                  Proceed to Checkout
                </Link>

                <div className="mt-4 text-xs text-gray-500 text-center">
                  <p>Secure checkout powered by Stripe</p>
                  <p className="mt-1">Free shipping on orders over $50</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}