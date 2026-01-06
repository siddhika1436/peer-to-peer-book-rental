import { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Calendar, MessageSquare, User } from 'lucide-react';
import { Button } from './ui/button';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { createClient } from '../utils/supabase/client';

interface BookDetailsPageProps {
  bookId: string;
  onBack: () => void;
  onNavigateToChat: (conversationId: string, recipientId: string, recipientName: string) => void;
}

export function BookDetailsPage({ bookId, onBack, onNavigateToChat }: BookDetailsPageProps) {
  const [book, setBook] = useState<any>(null);
  const [owner, setOwner] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [requestLoading, setRequestLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchBookDetails();
  }, [bookId]);

  const fetchBookDetails = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c4f2ce41/books/${bookId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      const data = await response.json();
      if (response.ok) {
        setBook(data.book);
        setOwner(data.owner);
      } else {
        console.error('Failed to fetch book:', data);
      }
    } catch (error) {
      console.error('Error fetching book:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestRent = async () => {
    if (!startDate || !endDate) {
      alert('Please select start and end dates');
      return;
    }

    setRequestLoading(true);

    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        alert('Please log in to rent books');
        return;
      }

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c4f2ce41/rentals`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            bookId,
            startDate,
            endDate,
          }),
        }
      );

      const data = await response.json();
      if (response.ok) {
        alert('Rental request sent! The owner will be notified.');
        fetchBookDetails(); // Refresh book status
      } else {
        alert(data.error || 'Failed to request rental');
      }
    } catch (error) {
      console.error('Error requesting rental:', error);
      alert('Failed to request rental');
    } finally {
      setRequestLoading(false);
    }
  };

  const handleChatWithOwner = () => {
    if (book && owner) {
      const conversationId = `${book.id}-${owner.id}`;
      onNavigateToChat(conversationId, owner.id, owner.name);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Book not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Browse
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Book Image */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="aspect-[3/4] bg-gray-100">
              <ImageWithFallback
                src={book.imageUrl}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Book Details */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-3xl mb-2">{book.title}</h1>
                  <p className="text-xl text-gray-600">by {book.author}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm ${
                    book.status === 'available'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {book.status === 'available' ? 'Available' : 'Rented'}
                </span>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin className="w-5 h-5" />
                  <span>{book.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Genre:</span>
                  <span className="px-2 py-1 bg-blue-50 text-[#3B82F6] rounded text-sm">
                    {book.genre}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Condition:</span>
                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm">
                    {book.condition}
                  </span>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4 mb-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl text-[#3B82F6]">${book.pricePerDay}</span>
                  <span className="text-gray-600">per day</span>
                </div>
              </div>

              {book.description && (
                <div className="mb-6">
                  <h3 className="mb-2">Description</h3>
                  <p className="text-gray-600">{book.description}</p>
                </div>
              )}

              {book.status === 'available' && (
                <div className="space-y-4 mb-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-600 mb-1 block">Start Date</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 mb-1 block">End Date</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        min={startDate || new Date().toISOString().split('T')[0]}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {book.status === 'available' && (
                  <Button
                    onClick={handleRequestRent}
                    disabled={requestLoading}
                    className="w-full bg-[#3B82F6] hover:bg-[#2563EB]"
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    {requestLoading ? 'Requesting...' : 'Request to Rent'}
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={handleChatWithOwner}
                  className="w-full"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Chat with Owner
                </Button>
              </div>
            </div>

            {/* Owner Profile */}
            {owner && (
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <h3 className="mb-4">Book Owner</h3>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#3B82F6] rounded-full flex items-center justify-center text-white text-xl">
                    {owner.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <p>{owner.name}</p>
                    <p className="text-sm text-gray-600">{owner.email}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
