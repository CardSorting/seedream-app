'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import AuthButton from '@/components/AuthButton';

interface GeneratedImage {
  id: number;
  prompt: string;
  imageUrl: string;
  localPath: string | null;
  createdAt: string;
  status: 'generating' | 'completed' | 'failed';
}

export default function Home() {
  const { data: session, status } = useSession();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session) {
      fetchImages();
    }
  }, [session]);

  const fetchImages = async () => {
    try {
      const response = await fetch('/api/images');
      if (response.ok) {
        const data = await response.json();
        setImages(data);
      }
    } catch (error) {
      console.error('Error fetching images:', error);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      });

      if (response.ok) {
        const newImage = await response.json();
        setImages(prev => [newImage, ...prev]);
        setPrompt('');
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to generate image');
      }
    } catch (error) {
      setError('Failed to generate image');
      console.error('Error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  if (status === 'loading') {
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
            Seedream Image Generator
          </h1>
          <p className="text-gray-600 mb-8">
            Generate stunning images using Seedream 3.0 AI model
          </p>
          <AuthButton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-8">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-12">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                Seedream Image Generator
              </h1>
              <p className="text-gray-600">
                Generate stunning images using Seedream 3.0 AI model
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/marketplace"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Marketplace
              </Link>
              <Link
                href="/stickers"
                className="bg-pink-600 text-white px-4 py-2 rounded-lg hover:bg-pink-700 transition-colors"
              >
                Stickers
              </Link>
              <Link
                href="/reviews"
                className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
              >
                Reviews
              </Link>
              <Link
                href="/gallery"
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                My Gallery
              </Link>
              <AuthButton />
            </div>
          </div>
        </header>

        <form onSubmit={handleGenerate} className="mb-12">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
              Image Prompt
            </label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A cinematic, photorealistic medium shot capturing the nostalgic warmth of a mid-2000s indie film..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              rows={4}
              disabled={isGenerating}
            />
            {error && (
              <p className="text-red-600 text-sm mt-2">{error}</p>
            )}
            <button
              type="submit"
              disabled={isGenerating || !prompt.trim()}
              className="mt-4 w-full bg-purple-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isGenerating ? 'Generating...' : 'Generate Image'}
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {images.map((image) => (
            <div key={image.id} className="bg-white rounded-lg shadow-lg overflow-hidden">
              {image.status === 'completed' && image.localPath && (
                <div className="aspect-square relative">
                  <Image
                    src={image.localPath}
                    alt={image.prompt}
                    fill
                    className="object-cover"
                  />
                </div>
              )}
              {image.status === 'generating' && (
                <div className="aspect-square bg-gray-200 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                </div>
              )}
              {image.status === 'failed' && (
                <div className="aspect-square bg-gray-200 flex items-center justify-center">
                  <p className="text-red-600">Failed to generate</p>
                </div>
              )}
              <div className="p-4">
                <p className="text-sm text-gray-600 line-clamp-3">
                  {image.prompt}
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  {new Date(image.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>

        {images.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No images generated yet. Create your first image above!</p>
          </div>
        )}
      </div>
    </div>
  );
}
