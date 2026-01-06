import { useState, useEffect } from 'react';
import { BookOpen, Package, Clock, CheckCircle, Star, Trash2 } from 'lucide-react';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { createClient } from '../utils/supabase/client';

interface MyRentalsDashboardProps {
  onNavigateToBook: (bookId: string) => void;
}

export function MyRentalsDashboard({ onNavigateToBook }: MyRentalsDashboardProps) {
  const [myBooks, setMyBooks] = useState<any[]>([]);
  const [rentedBooks, setRentedBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) return;

      // Fetch all books and rentals
      const [booksRes, rentalsRes] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-c4f2ce41/books`, {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-c4f2ce41/rentals/my`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }),
      ]);

      const booksData = await booksRes.json();
      const rentalsData = await rentalsRes.json();

      if (booksRes.ok) {
        const userBooks = booksData.books.filter(
          (book: any) => book.ownerId === session.user.id
        );
        setMyBooks(userBooks);
      }

      if (rentalsRes.ok) {
        const userRentals = rentalsData.rentals.filter(
          (rental: any) => rental.renterId === session.user.id
        );
        setRentedBooks(userRentals);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateBookStatus = async (bookId: string, status: string) => {
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) return;

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c4f2ce41/books/${bookId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error updating book:', error);
    }
  };

  const deleteBook = async (bookId: string) => {
    if (!confirm('Are you sure you want to delete this book?')) return;

    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) return;

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c4f2ce41/books/${bookId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting book:', error);
    }
  };

  const updateRentalStatus = async (rentalId: string, status: string) => {
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) return;

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-c4f2ce41/rentals/${rentalId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error updating rental:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-700';
      case 'rented':
        return 'bg-blue-100 text-blue-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'active':
        return 'bg-blue-100 text-blue-700';
      case 'completed':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl mb-2">My Rentals</h1>
          <p className="text-gray-600">Manage your books and rental requests</p>
        </div>

        <Tabs defaultValue="my-books" className="space-y-6">
          <TabsList className="bg-white">
            <TabsTrigger value="my-books">Books I Own ({myBooks.length})</TabsTrigger>
            <TabsTrigger value="rented">Books I Rented ({rentedBooks.length})</TabsTrigger>
          </TabsList>

          {/* Books I Own */}
          <TabsContent value="my-books">
            {myBooks.length === 0 ? (
              <div className="bg-white rounded-xl p-12 text-center">
                <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">You haven't listed any books yet</p>
                <Button className="bg-[#3B82F6] hover:bg-[#2563EB]">
                  List Your First Book
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myBooks.map((book) => (
                  <div
                    key={book.id}
                    className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100"
                  >
                    <div
                      className="aspect-[3/4] overflow-hidden bg-gray-100 cursor-pointer"
                      onClick={() => onNavigateToBook(book.id)}
                    >
                      <ImageWithFallback
                        src={book.imageUrl}
                        alt={book.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="p-4">
                      <h3 className="text-lg mb-1 line-clamp-1">{book.title}</h3>
                      <p className="text-sm text-gray-600 mb-3">by {book.author}</p>

                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[#3B82F6]">${book.pricePerDay}/day</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(book.status)}`}>
                          {book.status}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {book.status === 'available' && (
                          <Button
                            onClick={() => updateBookStatus(book.id, 'rented')}
                            variant="outline"
                            size="sm"
                            className="w-full"
                          >
                            Mark as Rented
                          </Button>
                        )}
                        {book.status === 'rented' && (
                          <Button
                            onClick={() => updateBookStatus(book.id, 'available')}
                            variant="outline"
                            size="sm"
                            className="w-full"
                          >
                            Mark as Available
                          </Button>
                        )}
                        <Button
                          onClick={() => deleteBook(book.id)}
                          variant="outline"
                          size="sm"
                          className="w-full text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Books I Rented */}
          <TabsContent value="rented">
            {rentedBooks.length === 0 ? (
              <div className="bg-white rounded-xl p-12 text-center">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">You haven't rented any books yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {rentedBooks.map((rental) => (
                  <div
                    key={rental.id}
                    className="bg-white rounded-xl shadow-sm p-6 border border-gray-100"
                  >
                    <div className="flex flex-col md:flex-row gap-6">
                      <div
                        className="w-full md:w-32 h-44 rounded-lg overflow-hidden bg-gray-100 cursor-pointer flex-shrink-0"
                        onClick={() => onNavigateToBook(rental.book.id)}
                      >
                        <ImageWithFallback
                          src={rental.book.imageUrl}
                          alt={rental.book.title}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="text-xl mb-1">{rental.book.title}</h3>
                            <p className="text-gray-600">by {rental.book.author}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-sm ${getStatusColor(rental.status)}`}>
                            {rental.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                          <div>
                            <span className="text-gray-600">Start Date:</span>
                            <p>{new Date(rental.startDate).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <span className="text-gray-600">End Date:</span>
                            <p>{new Date(rental.endDate).toLocaleDateString()}</p>
                          </div>
                        </div>

                        {rental.status === 'pending' && (
                          <p className="text-sm text-yellow-600 mb-4">
                            Waiting for owner approval
                          </p>
                        )}

                        {rental.status === 'active' && (
                          <Button
                            onClick={() => updateRentalStatus(rental.id, 'completed')}
                            size="sm"
                            className="bg-[#3B82F6] hover:bg-[#2563EB]"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Mark as Returned
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
