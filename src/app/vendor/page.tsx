'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import AuthButton from '@/components/AuthButton';

interface VendorProfile {
  id: string;
  businessName: string;
  description: string | null;
  contactEmail: string | null;
  phoneNumber: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  country: string | null;
  website: string | null;
  taxId: string | null;
  status: 'pending' | 'approved' | 'suspended';
  commissionRate: number;
  createdAt: string;
}

export default function VendorDashboard() {
  const { data: session, status } = useSession();
  const [vendor, setVendor] = useState<VendorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRegistration, setShowRegistration] = useState(false);
  const [registrationData, setRegistrationData] = useState({
    businessName: '',
    description: '',
    contactEmail: '',
    phoneNumber: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    website: '',
    taxId: ''
  });

  useEffect(() => {
    if (session) {
      fetchVendorProfile();
    }
  }, [session]);

  const fetchVendorProfile = async () => {
    try {
      const response = await fetch('/api/vendor/profile');
      if (response.ok) {
        const data = await response.json();
        setVendor(data);
      } else if (response.status === 404) {
        setShowRegistration(true);
      }
    } catch (error) {
      console.error('Error fetching vendor profile:', error);
      setShowRegistration(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/vendor/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registrationData)
      });

      if (response.ok) {
        await fetchVendorProfile();
        setShowRegistration(false);
      } else {
        const error = await response.json();
        alert(error.error || 'Registration failed');
      }
    } catch (error) {
      console.error('Error registering vendor:', error);
      alert('Registration failed');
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
            Vendor Dashboard
          </h1>
          <p className="text-gray-600 mb-8">
            Please sign in to access the vendor dashboard
          </p>
          <AuthButton />
        </div>
      </div>
    );
  }

  if (showRegistration) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-6">
              Become a Vendor
            </h1>
            <p className="text-gray-600 mb-8">
              Join our marketplace and start selling your sticker designs! Fill out the form below to register as a vendor.
            </p>

            <form onSubmit={handleRegistration} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Business Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={registrationData.businessName}
                    onChange={(e) => setRegistrationData({...registrationData, businessName: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={registrationData.contactEmail}
                    onChange={(e) => setRegistrationData({...registrationData, contactEmail: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={registrationData.phoneNumber}
                    onChange={(e) => setRegistrationData({...registrationData, phoneNumber: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Website
                  </label>
                  <input
                    type="url"
                    value={registrationData.website}
                    onChange={(e) => setRegistrationData({...registrationData, website: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business Description
                </label>
                <textarea
                  rows={3}
                  value={registrationData.description}
                  onChange={(e) => setRegistrationData({...registrationData, description: e.target.value})}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  placeholder="Tell us about your business and design style..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address *
                </label>
                <input
                  type="text"
                  required
                  value={registrationData.address}
                  onChange={(e) => setRegistrationData({...registrationData, address: e.target.value})}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={registrationData.city}
                    onChange={(e) => setRegistrationData({...registrationData, city: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={registrationData.state}
                    onChange={(e) => setRegistrationData({...registrationData, state: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ZIP Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={registrationData.zipCode}
                    onChange={(e) => setRegistrationData({...registrationData, zipCode: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={registrationData.country}
                    onChange={(e) => setRegistrationData({...registrationData, country: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tax ID (Optional)
                </label>
                <input
                  type="text"
                  value={registrationData.taxId}
                  onChange={(e) => setRegistrationData({...registrationData, taxId: e.target.value})}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  placeholder="For tax reporting purposes"
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Register as Vendor
                </button>
                <Link
                  href="/"
                  className="flex-1 bg-gray-600 text-white py-3 px-6 rounded-lg hover:bg-gray-700 transition-colors text-center"
                >
                  Cancel
                </Link>
              </div>
            </form>
          </div>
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
                Vendor Dashboard
              </h1>
              <p className="text-gray-600">
                Manage your sticker business and track your sales
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Home
              </Link>
              <AuthButton />
            </div>
          </div>
        </header>

        {/* Vendor Status Banner */}
        <div className={`rounded-lg p-4 mb-8 ${
          vendor?.status === 'approved' 
            ? 'bg-green-100 border border-green-200' 
            : vendor?.status === 'pending'
            ? 'bg-yellow-100 border border-yellow-200'
            : 'bg-red-100 border border-red-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              vendor?.status === 'approved' 
                ? 'bg-green-500' 
                : vendor?.status === 'pending'
                ? 'bg-yellow-500'
                : 'bg-red-500'
            }`}></div>
            <div>
              <h3 className="font-semibold">
                Status: {vendor?.status?.charAt(0).toUpperCase() + vendor?.status?.slice(1)}
              </h3>
              <p className="text-sm">
                {vendor?.status === 'approved' && 'Your vendor account is active and you can start selling!'}
                {vendor?.status === 'pending' && 'Your vendor application is under review. You\'ll be notified once approved.'}
                {vendor?.status === 'suspended' && 'Your vendor account has been suspended. Please contact support.'}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Products</h3>
            <p className="text-3xl font-bold text-green-600">0</p>
            <p className="text-sm text-gray-500">Active listings</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Orders</h3>
            <p className="text-3xl font-bold text-blue-600">0</p>
            <p className="text-sm text-gray-500">Total orders</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Revenue</h3>
            <p className="text-3xl font-bold text-purple-600">$0</p>
            <p className="text-sm text-gray-500">Total earnings</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Commission</h3>
            <p className="text-3xl font-bold text-orange-600">{vendor ? Math.round(vendor.commissionRate * 100) : 15}%</p>
            <p className="text-sm text-gray-500">Platform fee</p>
          </div>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            href="/vendor/products"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Manage Products</h3>
              <p className="text-sm text-gray-600">Create and manage your sticker listings</p>
            </div>
          </Link>

          <Link
            href="/vendor/orders"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">View Orders</h3>
              <p className="text-sm text-gray-600">Track your sales and order status</p>
            </div>
          </Link>

          <Link
            href="/vendor/analytics"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Analytics</h3>
              <p className="text-sm text-gray-600">View your sales performance</p>
            </div>
          </Link>
        </div>

        {/* Vendor Profile Summary */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Business Profile</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-gray-700 mb-2">Business Name</h3>
              <p className="text-gray-600">{vendor?.businessName}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-700 mb-2">Contact Email</h3>
              <p className="text-gray-600">{vendor?.contactEmail}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-700 mb-2">Location</h3>
              <p className="text-gray-600">
                {vendor?.city}, {vendor?.state} {vendor?.zipCode}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-700 mb-2">Member Since</h3>
              <p className="text-gray-600">
                {vendor?.createdAt ? new Date(vendor.createdAt).toLocaleDateString() : 'N/A'}
              </p>
            </div>
          </div>
          {vendor?.description && (
            <div className="mt-6">
              <h3 className="font-semibold text-gray-700 mb-2">Description</h3>
              <p className="text-gray-600">{vendor.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}