'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import AuthButton from '@/components/AuthButton';

interface VendorOrder {
  orderItem: {
    id: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    vendorPayout: number;
    createdAt: string;
  };
  order: {
    id: string;
    orderNumber: string;
    status: string;
    shippingAddress: string;
    createdAt: string;
  };
  product: {
    id: string;
    title: string;
    dimensions: string | null;
    material: string;
  };
  image: {
    localPath: string | null;
    originalPrompt: string | null;
  };
  customer: {
    name: string | null;
    email: string | null;
  };
}

export default function VendorOrders() {
  const { data: session, status } = useSession();
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (session) {
      fetchOrders();
    }
  }, [session]);

  const fetchOrders = async () => {
    try {
      const response = await fetch('/api/vendor/orders');
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = orders.filter(order => {
    if (statusFilter === 'all') return true;
    return order.order.status === statusFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-blue-100 text-blue-800';
      case 'processing': return 'bg-yellow-100 text-yellow-800';
      case 'printed': return 'bg-purple-100 text-purple-800';
      case 'shipped': return 'bg-green-100 text-green-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Vendor Orders
          </h1>
          <p className="text-gray-600 mb-8">
            Please sign in to view your orders
          </p>
          <AuthButton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-12">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                Your Orders
              </h1>
              <p className="text-gray-600">
                Track and manage your product sales
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/vendor"
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Dashboard
              </Link>
              <AuthButton />
            </div>
          </div>
        </header>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              >
                <option value="all">All Orders</option>
                <option value="paid">Paid</option>
                <option value="processing">Processing</option>
                <option value="printed">Printed</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="flex-1 text-right">
              <p className="text-sm text-gray-600">
                Showing {filteredOrders.length} of {orders.length} orders
              </p>
            </div>
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-gray-400 mb-4">
              <svg className="w-24 h-24 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-600 mb-2">
              {statusFilter === 'all' ? 'No orders yet' : `No ${statusFilter} orders`}
            </h3>
            <p className="text-gray-500 mb-6">
              {statusFilter === 'all' 
                ? 'Orders will appear here when customers purchase your products'
                : `No orders with ${statusFilter} status found`
              }
            </p>
            {statusFilter === 'all' && (
              <Link
                href="/vendor/products"
                className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
              >
                Manage Products
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {filteredOrders.map((orderData) => {
              const shippingAddress = JSON.parse(orderData.order.shippingAddress);
              
              return (
                <div key={orderData.orderItem.id} className="bg-white rounded-lg shadow-lg p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Product Image */}
                    <div className="lg:col-span-1">
                      {orderData.image.localPath && (
                        <div className="aspect-square relative bg-gray-50 rounded-lg overflow-hidden">
                          <Image
                            src={orderData.image.localPath}
                            alt={orderData.product.title}
                            fill
                            className="object-contain"
                          />
                        </div>
                      )}
                    </div>

                    {/* Product & Order Details */}
                    <div className="lg:col-span-2">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-800">
                            {orderData.product.title}
                          </h3>
                          <p className="text-sm text-gray-600">
                            {orderData.product.material} • {orderData.product.dimensions}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(orderData.order.status)}`}>
                          {orderData.order.status.charAt(0).toUpperCase() + orderData.order.status.slice(1)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500">Order Number</p>
                          <p className="font-medium">{orderData.order.orderNumber}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Order Date</p>
                          <p className="font-medium">
                            {new Date(orderData.order.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Customer</p>
                          <p className="font-medium">{orderData.customer.name || 'Anonymous'}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Quantity</p>
                          <p className="font-medium">{orderData.orderItem.quantity}</p>
                        </div>
                      </div>

                      <div className="mt-4 p-3 bg-gray-50 rounded">
                        <p className="text-sm text-gray-600 mb-1">Shipping Address:</p>
                        <p className="text-sm">
                          {shippingAddress.name}<br />
                          {shippingAddress.address}<br />
                          {shippingAddress.city}, {shippingAddress.state} {shippingAddress.zipCode}
                        </p>
                      </div>
                    </div>

                    {/* Financial Details */}
                    <div className="lg:col-span-1">
                      <div className="bg-green-50 rounded-lg p-4">
                        <h4 className="font-semibold text-green-800 mb-3">Your Earnings</h4>
                        
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Unit Price:</span>
                            <span className="font-medium">${orderData.orderItem.unitPrice.toFixed(2)}</span>
                          </div>
                          
                          <div className="flex justify-between">
                            <span className="text-gray-600">Total Sale:</span>
                            <span className="font-medium">${orderData.orderItem.totalPrice.toFixed(2)}</span>
                          </div>
                          
                          <div className="flex justify-between border-t pt-2">
                            <span className="text-green-700 font-medium">Your Payout:</span>
                            <span className="font-bold text-green-600">
                              ${orderData.orderItem.vendorPayout.toFixed(2)}
                            </span>
                          </div>
                          
                          <p className="text-xs text-gray-500 mt-2">
                            After {Math.round((1 - (orderData.orderItem.vendorPayout / orderData.orderItem.totalPrice)) * 100)}% platform fee
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Summary Stats */}
        {filteredOrders.length > 0 && (
          <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              {statusFilter === 'all' ? 'Total' : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)} Summary
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">
                  {filteredOrders.length}
                </p>
                <p className="text-sm text-gray-600">Orders</p>
              </div>
              
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600">
                  {filteredOrders.reduce((sum, order) => sum + order.orderItem.quantity, 0)}
                </p>
                <p className="text-sm text-gray-600">Items Sold</p>
              </div>
              
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">
                  ${filteredOrders.reduce((sum, order) => sum + order.orderItem.vendorPayout, 0).toFixed(2)}
                </p>
                <p className="text-sm text-gray-600">Total Earnings</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}