-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create enum for booking status
CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'cancelled', 'completed');

-- Create enum for payment status
CREATE TYPE public.payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  UNIQUE (user_id, role)
);

-- Create destinations table
CREATE TABLE public.destinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create tour_packages table
CREATE TABLE public.tour_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id UUID REFERENCES public.destinations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  duration_days INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  included TEXT[],
  max_group_size INTEGER DEFAULT 20,
  featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create hotels table
CREATE TABLE public.hotels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id UUID REFERENCES public.destinations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  address TEXT,
  star_rating INTEGER DEFAULT 3,
  price_per_night DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  amenities TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create flights table
CREATE TABLE public.flights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  airline TEXT NOT NULL,
  departure_city TEXT NOT NULL,
  arrival_city TEXT NOT NULL,
  departure_time TIMESTAMP WITH TIME ZONE NOT NULL,
  arrival_time TIMESTAMP WITH TIME ZONE NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  available_seats INTEGER DEFAULT 100,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  booking_type TEXT NOT NULL, -- 'tour', 'hotel', 'flight'
  reference_id UUID NOT NULL, -- ID of tour_package, hotel, or flight
  start_date DATE NOT NULL,
  end_date DATE,
  guests INTEGER DEFAULT 1,
  total_amount DECIMAL(10,2) NOT NULL,
  status booking_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create payments table
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method TEXT NOT NULL,
  transaction_id TEXT,
  status payment_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create reviews table
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  admin_reply TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tour_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for user_roles
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Public read access for destinations, tours, hotels, flights
CREATE POLICY "Anyone can view destinations" ON public.destinations FOR SELECT USING (true);
CREATE POLICY "Admins can manage destinations" ON public.destinations FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can view tour packages" ON public.tour_packages FOR SELECT USING (true);
CREATE POLICY "Admins can manage tour packages" ON public.tour_packages FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can view hotels" ON public.hotels FOR SELECT USING (true);
CREATE POLICY "Admins can manage hotels" ON public.hotels FOR ALL USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Anyone can view flights" ON public.flights FOR SELECT USING (true);
CREATE POLICY "Admins can manage flights" ON public.flights FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for bookings
CREATE POLICY "Users can view own bookings" ON public.bookings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create bookings" ON public.bookings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own bookings" ON public.bookings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all bookings" ON public.bookings FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update all bookings" ON public.bookings FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for payments
CREATE POLICY "Users can view own payments" ON public.payments FOR SELECT 
USING (EXISTS (SELECT 1 FROM public.bookings WHERE bookings.id = payments.booking_id AND bookings.user_id = auth.uid()));
CREATE POLICY "Users can create payments" ON public.payments FOR INSERT 
WITH CHECK (EXISTS (SELECT 1 FROM public.bookings WHERE bookings.id = payments.booking_id AND bookings.user_id = auth.uid()));
CREATE POLICY "Admins can view all payments" ON public.payments FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for reviews
CREATE POLICY "Anyone can view reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Users can create reviews" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reviews" ON public.reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can update all reviews" ON public.reviews FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for updating updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_tour_packages_updated_at BEFORE UPDATE ON public.tour_packages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger to create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert sample data
INSERT INTO public.destinations (name, country, description, image_url, featured) VALUES
('Bali', 'Indonesia', 'Tropical paradise with stunning beaches, ancient temples, and lush rice terraces', 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800', true),
('Santorini', 'Greece', 'Iconic white-washed buildings overlooking the crystal-clear Aegean Sea', 'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800', true),
('Tokyo', 'Japan', 'A mesmerizing blend of ancient traditions and cutting-edge technology', 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800', true),
('Maldives', 'Maldives', 'Overwater villas and pristine coral reefs in crystal-clear waters', 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800', true),
('Paris', 'France', 'The city of lights, love, and world-renowned art and cuisine', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800', true),
('Dubai', 'UAE', 'Futuristic skyline, luxury shopping, and desert adventures', 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800', true);

INSERT INTO public.tour_packages (destination_id, title, description, duration_days, price, image_url, included, featured) 
SELECT id, 'Bali Adventure', 'Explore the best of Bali - temples, beaches, and culture', 7, 1299.00, 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800', ARRAY['Hotel', 'Breakfast', 'Tours', 'Airport Transfer'], true
FROM public.destinations WHERE name = 'Bali';

INSERT INTO public.tour_packages (destination_id, title, description, duration_days, price, image_url, included, featured) 
SELECT id, 'Greek Island Hopping', 'Discover the magic of Santorini and nearby islands', 10, 2499.00, 'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800', ARRAY['Hotel', 'Ferry Tickets', 'Breakfast', 'Guide'], true
FROM public.destinations WHERE name = 'Santorini';

INSERT INTO public.tour_packages (destination_id, title, description, duration_days, price, image_url, included, featured) 
SELECT id, 'Tokyo Explorer', 'Experience the best of modern and traditional Japan', 8, 1899.00, 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800', ARRAY['Hotel', 'JR Pass', 'Breakfast', 'City Tours'], true
FROM public.destinations WHERE name = 'Tokyo';

INSERT INTO public.hotels (destination_id, name, description, address, star_rating, price_per_night, image_url, amenities)
SELECT id, 'Bali Paradise Resort', 'Luxury beachfront resort with infinity pool', 'Seminyak Beach, Bali', 5, 250.00, 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800', ARRAY['Pool', 'Spa', 'WiFi', 'Restaurant', 'Beach Access']
FROM public.destinations WHERE name = 'Bali';

INSERT INTO public.hotels (destination_id, name, description, address, star_rating, price_per_night, image_url, amenities)
SELECT id, 'Santorini Sunset Suites', 'Cliffside suites with caldera views', 'Oia, Santorini', 5, 450.00, 'https://images.unsplash.com/photo-1602343168117-bb8ffe3e2e9f?w=800', ARRAY['Pool', 'Breakfast', 'WiFi', 'Sunset Views']
FROM public.destinations WHERE name = 'Santorini';

INSERT INTO public.flights (airline, departure_city, arrival_city, departure_time, arrival_time, price, available_seats) VALUES
('Emirates', 'New York', 'Dubai', NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days' + INTERVAL '14 hours', 899.00, 50),
('Singapore Airlines', 'Los Angeles', 'Tokyo', NOW() + INTERVAL '10 days', NOW() + INTERVAL '10 days' + INTERVAL '12 hours', 750.00, 45),
('Qatar Airways', 'London', 'Maldives', NOW() + INTERVAL '14 days', NOW() + INTERVAL '14 days' + INTERVAL '10 hours', 1100.00, 30);