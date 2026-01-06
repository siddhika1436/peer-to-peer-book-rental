import { BookOpen, LogOut, User, LayoutDashboard, MessageSquare, Settings } from 'lucide-react';
import { Button } from './ui/button';

interface HeaderProps {
  user: any;
  onLogout: () => void;
  currentPage: string;
  onNavigate: (page: string) => void;
}

export function Header({ user, onLogout, currentPage, onNavigate }: HeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('home')}>
            <BookOpen className="w-8 h-8 text-[#3B82F6]" />
            <span className="text-xl">BookShare</span>
          </div>
          
          {user && (
            <nav className="hidden md:flex items-center gap-6">
              <button
                onClick={() => onNavigate('home')}
                className={`${
                  currentPage === 'home' ? 'text-[#3B82F6]' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Browse
              </button>
              <button
                onClick={() => onNavigate('my-rentals')}
                className={`${
                  currentPage === 'my-rentals' ? 'text-[#3B82F6]' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                My Rentals
              </button>
              <button
                onClick={() => onNavigate('messages')}
                className={`${
                  currentPage === 'messages' ? 'text-[#3B82F6]' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Messages
              </button>
              <button
                onClick={() => onNavigate('admin')}
                className={`${
                  currentPage === 'admin' ? 'text-[#3B82F6]' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Admin
              </button>
            </nav>
          )}
          
          {user ? (
            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-2">
                <div className="w-8 h-8 bg-[#3B82F6] rounded-full flex items-center justify-center text-white">
                  {user.user_metadata?.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <span className="text-sm">{user.user_metadata?.name || 'User'}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={onLogout}>
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
