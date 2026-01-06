import { Hono } from 'npm:hono';
import { cors } from 'npm:hono/cors';
import { logger } from 'npm:hono/logger';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const app = new Hono();

app.use('*', cors());
app.use('*', logger(console.log));

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// Initialize storage bucket
const bucketName = 'make-c4f2ce41-book-images';
const { data: buckets } = await supabase.storage.listBuckets();
const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
if (!bucketExists) {
  await supabase.storage.createBucket(bucketName, { public: false });
}

// Helper to verify auth
async function getUserFromToken(authHeader: string | null) {
  if (!authHeader) return null;
  const accessToken = authHeader.split(' ')[1];
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (error) console.log('Auth error:', error);
  return user;
}

// Auth routes
app.post('/make-server-c4f2ce41/signup', async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.log('Signup error:', error);
      return c.json({ error: error.message }, 400);
    }

    // Create user profile in KV store
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email,
      name,
      createdAt: new Date().toISOString()
    });

    return c.json({ user: data.user });
  } catch (error) {
    console.log('Signup error:', error);
    return c.json({ error: 'Failed to sign up' }, 500);
  }
});

app.post('/make-server-c4f2ce41/reset-password', async (c) => {
  try {
    const { email } = await c.req.json();
    
    const { error } = await supabase.auth.resetPasswordForEmail(email);

    if (error) {
      console.log('Password reset error:', error);
      return c.json({ error: error.message }, 400);
    }

    return c.json({ message: 'Password reset email sent' });
  } catch (error) {
    console.log('Password reset error:', error);
    return c.json({ error: 'Failed to send reset email' }, 500);
  }
});

// Books routes
app.get('/make-server-c4f2ce41/books', async (c) => {
  try {
    const genre = c.req.query('genre');
    const search = c.req.query('search');
    const location = c.req.query('location');
    
    const allBooks = await kv.getByPrefix('book:');
    
    let filteredBooks = allBooks;
    
    if (genre) {
      filteredBooks = filteredBooks.filter(book => book.genre === genre);
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      filteredBooks = filteredBooks.filter(book => 
        book.title.toLowerCase().includes(searchLower) ||
        book.author.toLowerCase().includes(searchLower)
      );
    }
    
    if (location) {
      filteredBooks = filteredBooks.filter(book => 
        book.location.toLowerCase().includes(location.toLowerCase())
      );
    }
    
    return c.json({ books: filteredBooks });
  } catch (error) {
    console.log('Fetch books error:', error);
    return c.json({ error: 'Failed to fetch books' }, 500);
  }
});

app.get('/make-server-c4f2ce41/books/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const book = await kv.get(`book:${id}`);
    
    if (!book) {
      return c.json({ error: 'Book not found' }, 404);
    }
    
    // Get owner info
    const owner = await kv.get(`user:${book.ownerId}`);
    
    return c.json({ book, owner });
  } catch (error) {
    console.log('Fetch book error:', error);
    return c.json({ error: 'Failed to fetch book' }, 500);
  }
});

app.post('/make-server-c4f2ce41/books', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { title, author, genre, condition, pricePerDay, location, description, imageUrl } = await c.req.json();
    
    const bookId = crypto.randomUUID();
    const book = {
      id: bookId,
      title,
      author,
      genre,
      condition,
      pricePerDay,
      location,
      description,
      imageUrl,
      ownerId: user.id,
      status: 'available',
      createdAt: new Date().toISOString()
    };
    
    await kv.set(`book:${bookId}`, book);
    
    return c.json({ book });
  } catch (error) {
    console.log('Create book error:', error);
    return c.json({ error: 'Failed to create book' }, 500);
  }
});

app.put('/make-server-c4f2ce41/books/:id', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const id = c.req.param('id');
    const book = await kv.get(`book:${id}`);
    
    if (!book) {
      return c.json({ error: 'Book not found' }, 404);
    }
    
    if (book.ownerId !== user.id) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    
    const updates = await c.req.json();
    const updatedBook = { ...book, ...updates };
    
    await kv.set(`book:${id}`, updatedBook);
    
    return c.json({ book: updatedBook });
  } catch (error) {
    console.log('Update book error:', error);
    return c.json({ error: 'Failed to update book' }, 500);
  }
});

app.delete('/make-server-c4f2ce41/books/:id', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const id = c.req.param('id');
    const book = await kv.get(`book:${id}`);
    
    if (!book) {
      return c.json({ error: 'Book not found' }, 404);
    }
    
    if (book.ownerId !== user.id) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    
    await kv.del(`book:${id}`);
    
    return c.json({ message: 'Book deleted' });
  } catch (error) {
    console.log('Delete book error:', error);
    return c.json({ error: 'Failed to delete book' }, 500);
  }
});

// Rentals routes
app.get('/make-server-c4f2ce41/rentals/my', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const allRentals = await kv.getByPrefix('rental:');
    const myRentals = allRentals.filter(rental => 
      rental.renterId === user.id || rental.ownerId === user.id
    );
    
    // Get book details for each rental
    const rentalsWithBooks = await Promise.all(
      myRentals.map(async (rental) => {
        const book = await kv.get(`book:${rental.bookId}`);
        return { ...rental, book };
      })
    );
    
    return c.json({ rentals: rentalsWithBooks });
  } catch (error) {
    console.log('Fetch rentals error:', error);
    return c.json({ error: 'Failed to fetch rentals' }, 500);
  }
});

app.post('/make-server-c4f2ce41/rentals', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { bookId, startDate, endDate } = await c.req.json();
    
    const book = await kv.get(`book:${bookId}`);
    if (!book) {
      return c.json({ error: 'Book not found' }, 404);
    }
    
    if (book.status !== 'available') {
      return c.json({ error: 'Book is not available' }, 400);
    }
    
    const rentalId = crypto.randomUUID();
    const rental = {
      id: rentalId,
      bookId,
      renterId: user.id,
      ownerId: book.ownerId,
      startDate,
      endDate,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    await kv.set(`rental:${rentalId}`, rental);
    
    return c.json({ rental });
  } catch (error) {
    console.log('Create rental error:', error);
    return c.json({ error: 'Failed to create rental' }, 500);
  }
});

app.put('/make-server-c4f2ce41/rentals/:id', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const id = c.req.param('id');
    const rental = await kv.get(`rental:${id}`);
    
    if (!rental) {
      return c.json({ error: 'Rental not found' }, 404);
    }
    
    if (rental.ownerId !== user.id && rental.renterId !== user.id) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    
    const updates = await c.req.json();
    const updatedRental = { ...rental, ...updates };
    
    await kv.set(`rental:${id}`, updatedRental);
    
    // Update book status if rental status changed
    if (updates.status === 'active') {
      const book = await kv.get(`book:${rental.bookId}`);
      await kv.set(`book:${rental.bookId}`, { ...book, status: 'rented' });
    } else if (updates.status === 'completed') {
      const book = await kv.get(`book:${rental.bookId}`);
      await kv.set(`book:${rental.bookId}`, { ...book, status: 'available' });
    }
    
    return c.json({ rental: updatedRental });
  } catch (error) {
    console.log('Update rental error:', error);
    return c.json({ error: 'Failed to update rental' }, 500);
  }
});

// Messages routes (for chat)
app.get('/make-server-c4f2ce41/messages/:conversationId', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const conversationId = c.req.param('conversationId');
    const messages = await kv.getByPrefix(`message:${conversationId}:`);
    
    // Sort by timestamp
    messages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    return c.json({ messages });
  } catch (error) {
    console.log('Fetch messages error:', error);
    return c.json({ error: 'Failed to fetch messages' }, 500);
  }
});

app.post('/make-server-c4f2ce41/messages', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { conversationId, text, recipientId } = await c.req.json();
    
    const messageId = crypto.randomUUID();
    const message = {
      id: messageId,
      conversationId,
      senderId: user.id,
      recipientId,
      text,
      timestamp: new Date().toISOString()
    };
    
    await kv.set(`message:${conversationId}:${messageId}`, message);
    
    return c.json({ message });
  } catch (error) {
    console.log('Send message error:', error);
    return c.json({ error: 'Failed to send message' }, 500);
  }
});

// Reviews routes
app.post('/make-server-c4f2ce41/reviews', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { rentalId, rating, comment } = await c.req.json();
    
    const reviewId = crypto.randomUUID();
    const review = {
      id: reviewId,
      rentalId,
      reviewerId: user.id,
      rating,
      comment,
      createdAt: new Date().toISOString()
    };
    
    await kv.set(`review:${reviewId}`, review);
    
    return c.json({ review });
  } catch (error) {
    console.log('Create review error:', error);
    return c.json({ error: 'Failed to create review' }, 500);
  }
});

// Admin routes
app.get('/make-server-c4f2ce41/admin/users', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // In a real app, you'd check for admin role here
    const users = await kv.getByPrefix('user:');
    
    return c.json({ users });
  } catch (error) {
    console.log('Fetch users error:', error);
    return c.json({ error: 'Failed to fetch users' }, 500);
  }
});

app.get('/make-server-c4f2ce41/admin/rentals', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const rentals = await kv.getByPrefix('rental:');
    
    return c.json({ rentals });
  } catch (error) {
    console.log('Fetch rentals error:', error);
    return c.json({ error: 'Failed to fetch rentals' }, 500);
  }
});

// Upload image route
app.post('/make-server-c4f2ce41/upload', async (c) => {
  try {
    const user = await getUserFromToken(c.req.header('Authorization'));
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ error: 'No file provided' }, 400);
    }
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;
    
    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, arrayBuffer, {
        contentType: file.type,
      });
    
    if (uploadError) {
      console.log('Upload error:', uploadError);
      return c.json({ error: 'Failed to upload file' }, 500);
    }
    
    const { data: signedUrlData } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(filePath, 60 * 60 * 24 * 365); // 1 year
    
    return c.json({ url: signedUrlData?.signedUrl });
  } catch (error) {
    console.log('Upload error:', error);
    return c.json({ error: 'Failed to upload file' }, 500);
  }
});

Deno.serve(app.fetch);
