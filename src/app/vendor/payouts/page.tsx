'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import AuthButton from '@/components/AuthButton';

interface PayoutData {
  vendor: {
    businessName: string;
    commissionRate: number;
  };
  earnings: {
    pending: number;
    lifetime: number;
  };
  payouts: Array<{
    id: string;
    amount: number;
    period: string;
    status: 'pending' | 'paid' | 'failed';
    stripeTransferId: string | null;
    createdAt: string;
  }>;
}

export default function VendorPayouts() {
  const { data: session, status } = useSession();
  const [payoutData, setPayoutData] = useState<PayoutData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (session) {
      fetchPayouts();
    }
  }, [session]);

  const fetchPayouts = async () => {
    try {
      const response = await fetch('/api/vendor/payouts');
      if (response.ok) {
        const data = await response.json();
        setPayoutData(data);
      }
    } catch (error) {
      console.error('Error fetching payouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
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
            Vendor Payouts
          </h1>
          <p className="text-gray-600 mb-8">
            Please sign in to view your payouts
          </p>
          <AuthButton />
        </div>
      </div>
    );
  }

  if (!payoutData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-red-600 mb-4">
            Payouts Unavailable
          </h1>
          <p className="text-gray-600 mb-8">
            Unable to load payout data
          </p>
          <Link
            href="/vendor"
            className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                Payouts & Earnings
              </h1>
              <p className="text-gray-600">
                Track your earnings and payout history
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

        {/* Earnings Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Earnings</p>
                <p className="text-3xl font-bold text-orange-600">
                  ${payoutData.earnings.pending.toFixed(2)}
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Available for next payout
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Lifetime Earnings</p>
                <p className="text-3xl font-bold text-green-600">
                  ${payoutData.earnings.lifetime.toFixed(2)}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Total earned to date
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Commission Rate</p>
                <p className="text-3xl font-bold text-blue-600">
                  {Math.round((1 - payoutData.vendor.commissionRate) * 100)}%
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              You keep {Math.round((1 - payoutData.vendor.commissionRate) * 100)}% of sales
            </p>
          </div>
        </div>

        {/* Payout Information */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Payout Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-blue-50 rounded-lg p-4">
              <h3 className="font-semibold text-blue-800 mb-3">How Payouts Work</h3>
              <ul className="text-sm text-blue-700 space-y-2">
                <li>• Payouts are processed monthly</li>
                <li>• Minimum payout amount: $50</li>
                <li>• Payments sent via Stripe transfers</li>
                <li>• Processing time: 1-3 business days</li>
              </ul>
            </div>

            <div className="bg-green-50 rounded-lg p-4">
              <h3 className="font-semibold text-green-800 mb-3">Revenue Breakdown</h3>
              <div className="text-sm text-green-700 space-y-2">
                <div className="flex justify-between">
                  <span>Your share:</span>
                  <span className="font-semibold">
                    {Math.round((1 - payoutData.vendor.commissionRate) * 100)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Platform fee:</span>
                  <span className="font-semibold">
                    {Math.round(payoutData.vendor.commissionRate * 100)}%
                  </span>
                </div>
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between font-semibold">
                    <span>Example: $100 sale</span>
                    <span>You get ${(100 * (1 - payoutData.vendor.commissionRate)).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Payout History */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Payout History</h2>
          
          {payoutData.payouts.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-24 h-24 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-600 mb-2">No payouts yet</h3>
              <p className="text-gray-500 mb-6">
                Payouts will appear here once you reach the minimum threshold
              </p>
              {payoutData.earnings.pending < 50 && (
                <p className="text-sm text-gray-400">
                  You need ${(50 - payoutData.earnings.pending).toFixed(2)} more to reach the minimum payout of $50
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {payoutData.payouts.map((payout) => (
                <div key={payout.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(payout.status)}`}>
                        {payout.status.charAt(0).toUpperCase() + payout.status.slice(1)}
                      </span>
                      <h4 className="font-semibold text-gray-800">
                        Payout for {payout.period}
                      </h4>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                      {new Date(payout.createdAt).toLocaleDateString()}
                    </p>
                    {payout.stripeTransferId && (
                      <p className="text-xs text-gray-500 mt-1">
                        Transfer ID: {payout.stripeTransferId}
                      </p>
                    )}
                  </div>
                  
                  <div className="text-right">
                    <p className="text-xl font-bold text-green-600">
                      ${payout.amount.toFixed(2)}
                    </p>
                    {payout.status === 'paid' && (
                      <p className="text-sm text-green-600">✓ Completed</p>
                    )}
                    {payout.status === 'pending' && (
                      <p className="text-sm text-yellow-600">⏳ Processing</p>
                    )}
                    {payout.status === 'failed' && (
                      <p className="text-sm text-red-600">✗ Failed</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Banking Information Notice */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-start">
            <div className="w-6 h-6 text-yellow-600 mt-1 mr-3">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-yellow-800 mb-2">Banking Information Required</h3>
              <p className="text-yellow-700 text-sm mb-3">
                To receive payouts, you'll need to provide your banking information through Stripe Connect. 
                This ensures secure and compliant payment processing.
              </p>
              <button className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition-colors text-sm">
                Set Up Banking (Coming Soon)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}