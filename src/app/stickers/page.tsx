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
  imageType: string;
}

export default function Stickers() {
  const { data: session, status } = useSession();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [stickers, setStickers] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session) {
      fetchStickers();
    }
  }, [session]);

  const fetchStickers = async () => {
    try {
      const response = await fetch('/api/images?type=sticker');
      if (response.ok) {
        const data = await response.json();
        setStickers(data);
      }
    } catch (error) {
      console.error('Error fetching stickers:', error);
    }
  };

  const formatStickerPrompt = (userPrompt: string) => {
    return `Kiss-cut vinyl sticker design, ${userPrompt}, flat illustration style, bold vibrant colors, clean white background, die-cut ready, high contrast, simple shapes, no gradients, vector art style, sticker aesthetic, minimal shadows, outlined design, perfect for cutting, commercial sticker quality, 300 DPI, centered composition`;
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);

    try {
      const formattedPrompt = formatStickerPrompt(prompt);
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          prompt: formattedPrompt,
          imageType: 'sticker',
          originalPrompt: prompt
        }),
      });

      if (response.ok) {
        const newSticker = await response.json();
        setStickers(prev => [newSticker, ...prev]);
        setPrompt('');
        await fetchStickers(); // Refresh the list
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to generate sticker');
      }
    } catch (error) {
      setError('Failed to generate sticker');
      console.error('Error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-orange-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Sticker Generator
          </h1>
          <p className="text-gray-600 mb-8">
            Create custom kiss-cut stickers with AI
          </p>
          <AuthButton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-orange-50 p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-4">
                Sticker Generator
              </h1>
              <p className="text-gray-600">
                Create custom kiss-cut vinyl stickers with AI
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Regular Images
              </Link>
              <Link
                href="/gallery"
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
              >
                Gallery
              </Link>
              <AuthButton />
            </div>
          </div>
        </header>

        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="bg-pink-50 border border-pink-200 rounded-lg p-4 mb-6">
            <h3 className="text-lg font-semibold text-pink-800 mb-2">
              🌟 Sticker Design Tips
            </h3>
            <ul className="text-sm text-pink-700 space-y-1">
              <li>• Keep designs simple and bold for best cutting results</li>
              <li>• Avoid fine details that may not cut well</li>
              <li>• High contrast works best for kiss-cut stickers</li>
              <li>• Your prompt will be automatically optimized for sticker design</li>
            </ul>
          </div>

          <form onSubmit={handleGenerate}>
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
              Sticker Design Prompt
            </label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="cute cat with sunglasses, cartoon style..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent resize-none"
              rows={3}
              disabled={isGenerating}
            />
            <div className="mt-2 text-xs text-gray-500">
              <strong>Final prompt will be:</strong> Kiss-cut vinyl sticker design, {prompt || '[your prompt]'}, flat illustration style, bold vibrant colors, clean white background, die-cut ready...
            </div>
            {error && (
              <p className="text-red-600 text-sm mt-2">{error}</p>
            )}
            <button
              type="submit"
              disabled={isGenerating || !prompt.trim()}
              className="mt-4 w-full bg-pink-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-pink-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isGenerating ? 'Generating Sticker...' : 'Generate Sticker'}
            </button>
          </form>
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Your Stickers</h2>
          {stickers.length > 0 && (
            <p className="text-sm text-gray-600 mb-4">
              {stickers.length} sticker{stickers.length !== 1 ? 's' : ''} generated
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stickers.map((sticker) => (
            <div key={sticker.id} className="bg-white rounded-lg shadow-lg overflow-hidden">
              {sticker.status === 'completed' && sticker.localPath && (
                <div className="aspect-square relative bg-white p-4">
                  <div className="relative w-full h-full">
                    <Image
                      src={sticker.localPath}
                      alt={sticker.prompt}
                      fill
                      className="object-contain"
                    />
                  </div>
                  <div className="absolute top-2 right-2 bg-pink-500 text-white px-2 py-1 rounded text-xs font-medium">
                    STICKER
                  </div>
                </div>
              )}
              {sticker.status === 'generating' && (
                <div className="aspect-square bg-gray-200 flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto mb-2"></div>
                    <p className="text-sm text-gray-600">Creating sticker...</p>
                  </div>
                </div>
              )}
              {sticker.status === 'failed' && (
                <div className="aspect-square bg-gray-200 flex items-center justify-center">
                  <p className="text-red-600">Failed to generate</p>
                </div>
              )}
              <div className="p-4">
                <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                  {sticker.prompt}
                </p>
                <p className="text-xs text-gray-400">
                  {new Date(sticker.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>

        {stickers.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <svg className="w-24 h-24 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No stickers yet</h3>
            <p className="text-gray-500">
              Create your first custom sticker design above!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}