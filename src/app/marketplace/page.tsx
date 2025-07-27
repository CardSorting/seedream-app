'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import AuthButton from '@/components/AuthButton';

interface Product {
  product: {
    id: string;
    title: string;
    description: string | null;
    price: number;
    dimensions: string | null;
    material: string;
    tags: string | null;
    views: number;
    sales: number;
    createdAt: string;
  };
  vendor: {
    id: string;
    businessName: string;
    logoUrl: string | null;
  };
  image: {
    id: number;
    localPath: string | null;
    originalPrompt: string | null;
  };
}

export default function Marketplace() {
  const { data: session } = useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [priceFilter, setPriceFilter] = useState('all');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products');
      if (response.ok) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter(item => {
    const matchesSearch = 
      item.product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.vendor.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.image.originalPrompt && item.image.originalPrompt.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesPrice = priceFilter === 'all' ||
      (priceFilter === 'under10' && item.product.price < 10) ||
      (priceFilter === '10to25' && item.product.price >= 10 && item.product.price <= 25) ||
      (priceFilter === 'over25' && item.product.price > 25);

    return matchesSearch && matchesPrice;
  });

  const addToCart = async (productId: string) => {
    if (!session) {
      alert('Please sign in to add items to cart');
      return;
    }

    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity: 1 })
      });

      if (response.ok) {
        alert('Added to cart!');
      } else {
        alert('Failed to add to cart');
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      alert('Failed to add to cart');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-8">
      <div className="max-w-7xl mx-auto">
        <header className="mb-12">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                Sticker Marketplace
              </h1>
              <p className="text-gray-600">
                Discover and purchase unique sticker designs from talented creators
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Create
              </Link>
              <Link
                href="/vendor"
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                Sell
              </Link>
              {session && (
                <Link
                  href="/cart"
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
                >
                  Cart
                </Link>
              )}
              <AuthButton />
            </div>
          </div>
        </header>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search stickers by title, vendor, or design..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <select
                value={priceFilter}
                onChange={(e) => setPriceFilter(e.target.value)}
                className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Prices</option>
                <option value="under10">Under $10</option>
                <option value="10to25">$10 - $25</option>
                <option value="over25">Over $25</option>
              </select>
            </div>
          </div>
        </div>

        {/* Featured Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Featured Stickers</h2>
          <div className="bg-gradient-to-r from-purple-100 to-blue-100 rounded-lg p-6 text-center">
            <p className="text-gray-600">Featured products will appear here once vendors mark their best designs!</p>
          </div>
        </div>

        {/* Products Grid */}
        <div className="mb-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-800">All Products</h2>
            <p className="text-gray-600">
              {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''} found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-gray-400 mb-4">
              <svg className="w-24 h-24 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-600 mb-2">
              {searchTerm || priceFilter !== 'all' ? 'No products match your search' : 'No products available'}
            </h3>
            <p className="text-gray-500 mb-6">
              {searchTerm || priceFilter !== 'all' 
                ? 'Try adjusting your search or filters' 
                : 'Be the first to start selling stickers!'
              }
            </p>
            {!searchTerm && priceFilter === 'all' && (
              <Link
                href="/vendor"
                className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors"
              >
                Become a Vendor
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredProducts.map((item) => (
              <div key={item.product.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                <Link href={`/product/${item.product.id}`} className="block">
                  {item.image.localPath && (
                    <div className="aspect-square relative bg-white p-4">
                      <Image
                        src={item.image.localPath}
                        alt={item.product.title}
                        fill
                        className="object-contain"
                      />
                    </div>
                  )}
                  
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-800 line-clamp-2 flex-1 hover:text-blue-600 transition-colors">
                        {item.product.title}
                      </h3>
                      <span className="text-lg font-bold text-green-600 ml-2">
                        ${item.product.price.toFixed(2)}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">
                      by {item.vendor.businessName}
                    </p>
                    
                    {item.product.description && (
                      <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                        {item.product.description}
                      </p>
                    )}
                    
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                      <span>{item.product.material}</span>
                      {item.product.dimensions && (
                        <span>{item.product.dimensions}</span>
                      )}
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-gray-400 mb-4">
                      <span>{item.product.views} views</span>
                      <span>{item.product.sales} sold</span>
                    </div>
                  </div>
                </Link>
                
                <div className="px-4 pb-4">
                  <button
                    onClick={() => addToCart(item.product.id)}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Call to Action */}
        {!loading && filteredProducts.length > 0 && (
          <div className="mt-16 bg-gradient-to-r from-green-100 to-blue-100 rounded-lg p-8 text-center">
            <h3 className="text-2xl font-bold text-gray-800 mb-4">
              Want to sell your designs?
            </h3>
            <p className="text-gray-600 mb-6">
              Join our marketplace and start earning from your creativity
            </p>
            <Link
              href="/vendor"
              className="inline-block bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition-colors font-medium"
            >
              Become a Vendor
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}