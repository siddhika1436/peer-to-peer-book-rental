import { useState, useEffect } from 'react';
import { createClient } from './utils/supabase/client';
import { Header } from './components/Header';
import { LoginPage } from './components/LoginPage';
import { SignupPage } from './components/SignupPage';
import { PasswordResetPage } from './components/PasswordResetPage';
import { HomePage } from './components/HomePage';
import { BookDetailsPage } from './components/BookDetailsPage';
import { AddBookPage } from './components/AddBookPage';
import { MyRentalsDashboard } from './components/MyRentalsDashboard';
import { ChatScreen } from './components/ChatScreen';
import { AdminDashboard } from './components/AdminDashboard';

type Page = 
  | 'login' 
  | 'signup' 
  | 'reset-password' 
  | 'home' 
  | 'book-details' 
  | 'add-book'
  | 'my-rentals'
  | 'chat'
  | 'admin';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Navigation state
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [chatState, setChatState] = useState<{
    conversationId: string;
    recipientId: string;
    recipientName: string;
  } | null>(null);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      setUser(session.user);
      setCurrentPage('home');
    }
    
    setLoading(false);

    // Listen for auth changes
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUser(session.user);
        setCurrentPage('home');
      } else {
        setUser(null);
        setCurrentPage('login');
      }
    });
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setCurrentPage('login');
  };

  const handleNavigate = (page: Page) => {
    setCurrentPage(page);
  };

  const handleNavigateToBook = (bookId: string) => {
    setSelectedBookId(bookId);
    setCurrentPage('book-details');
  };

  const handleNavigateToChat = (conversationId: string, recipientId: string, recipientName: string) => {
    setChatState({ conversationId, recipientId, recipientName });
    setCurrentPage('chat');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  // Auth pages (no header)
  if (currentPage === 'login') {
    return (
      <LoginPage
        onLoginSuccess={() => setCurrentPage('home')}
        onNavigateToSignup={() => setCurrentPage('signup')}
        onNavigateToReset={() => setCurrentPage('reset-password')}
      />
    );
  }

  if (currentPage === 'signup') {
    return (
      <SignupPage
        onSignupSuccess={() => setCurrentPage('home')}
        onNavigateToLogin={() => setCurrentPage('login')}
      />
    );
  }

  if (currentPage === 'reset-password') {
    return (
      <PasswordResetPage
        onNavigateToLogin={() => setCurrentPage('login')}
      />
    );
  }

  // Main app (with header)
  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        user={user}
        onLogout={handleLogout}
        currentPage={currentPage}
        onNavigate={handleNavigate}
      />

      {currentPage === 'home' && (
        <HomePage
          onNavigateToBook={handleNavigateToBook}
          onNavigateToAddBook={() => setCurrentPage('add-book')}
        />
      )}

      {currentPage === 'book-details' && selectedBookId && (
        <BookDetailsPage
          bookId={selectedBookId}
          onBack={() => setCurrentPage('home')}
          onNavigateToChat={handleNavigateToChat}
        />
      )}

      {currentPage === 'add-book' && (
        <AddBookPage
          onBack={() => setCurrentPage('home')}
          onSuccess={() => {
            setCurrentPage('my-rentals');
          }}
        />
      )}

      {currentPage === 'my-rentals' && (
        <MyRentalsDashboard
          onNavigateToBook={handleNavigateToBook}
        />
      )}

      {currentPage === 'chat' && chatState && (
        <ChatScreen
          conversationId={chatState.conversationId}
          recipientId={chatState.recipientId}
          recipientName={chatState.recipientName}
          onBack={() => setCurrentPage('home')}
        />
      )}

      {currentPage === 'admin' && (
        <AdminDashboard />
      )}
    </div>
  );
}
