import { MapPin } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface BookCardProps {
  book: {
    id: string;
    title: string;
    author: string;
    imageUrl: string;
    pricePerDay: number;
    location: string;
    status: string;
  };
  ownerName?: string;
  onClick: () => void;
}

export function BookCard({ book, ownerName, onClick }: BookCardProps) {
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden border border-gray-100"
    >
      <div className="aspect-[3/4] overflow-hidden bg-gray-100">
        <ImageWithFallback
          src={book.imageUrl}
          alt={book.title}
          className="w-full h-full object-cover"
        />
      </div>
      
      <div className="p-4">
        <h3 className="text-lg mb-1 line-clamp-1">{book.title}</h3>
        <p className="text-sm text-gray-600 mb-2">by {book.author}</p>
        
        <div className="flex items-center gap-1 text-sm text-gray-500 mb-3">
          <MapPin className="w-4 h-4" />
          <span className="line-clamp-1">{book.location}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[#3B82F6]">${book.pricePerDay}</span>
            <span className="text-sm text-gray-500">/day</span>
          </div>
          
          <span
            className={`text-xs px-2 py-1 rounded-full ${
              book.status === 'available'
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {book.status === 'available' ? 'Available' : 'Rented'}
          </span>
        </div>
        
        {ownerName && (
          <p className="text-xs text-gray-500 mt-2">Owner: {ownerName}</p>
        )}
      </div>
    </div>
  );
}
