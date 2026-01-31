import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Star, Wifi, Search, MapPin } from "lucide-react";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

interface Hotel {
  id: string;
  name: string;
  description: string;
  address: string;
  star_rating: number;
  price_per_night: number;
  image_url: string;
  amenities: string[];
  destinations?: {
    name: string;
    country: string;
  };
}

const Hotels = () => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("rating");

  useEffect(() => {
    fetchHotels();
  }, []);

  const fetchHotels = async () => {
    const { data, error } = await supabase
      .from("hotels")
      .select(`
        *,
        destinations (name, country)
      `)
      .order("star_rating", { ascending: false });

    if (!error && data) {
      setHotels(data);
    }
    setLoading(false);
  };

  const filteredHotels = hotels
    .filter((hotel) =>
      hotel.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      hotel.address?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "price-low":
          return a.price_per_night - b.price_per_night;
        case "price-high":
          return b.price_per_night - a.price_per_night;
        case "rating":
          return b.star_rating - a.star_rating;
        default:
          return 0;
      }
    });

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < rating ? "text-accent fill-accent" : "text-muted-foreground"
        }`}
      />
    ));
  };

  return (
    <Layout>
      <div className="min-h-screen pt-24 pb-12 bg-background">
        {/* Header */}
        <div className="bg-gradient-to-r from-sage to-ocean py-16">
          <div className="container mx-auto px-4 text-center text-white">
            <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4">
              Hotels & Resorts
            </h1>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">
              Find the perfect accommodation for your next adventure
            </p>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search hotels..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="rating">Star Rating</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Hotels Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="travel-card h-96 animate-pulse bg-muted" />
              ))}
            </div>
          ) : filteredHotels.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">No hotels found matching your criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredHotels.map((hotel) => (
                <div key={hotel.id} className="travel-card bg-card">
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={hotel.image_url || "/placeholder.svg"}
                      alt={hotel.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-4 left-4 flex gap-1">
                      {renderStars(hotel.star_rating)}
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-serif font-bold text-foreground mb-2">
                      {hotel.name}
                    </h3>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
                      <MapPin className="w-4 h-4" />
                      {hotel.address}
                    </div>
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                      {hotel.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {hotel.amenities?.slice(0, 4).map((amenity) => (
                        <Badge key={amenity} variant="secondary" className="text-xs">
                          {amenity}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <div>
                        <p className="text-sm text-muted-foreground">Per night</p>
                        <p className="text-2xl font-bold text-primary">
                          ${hotel.price_per_night.toLocaleString()}
                        </p>
                      </div>
                      <Link to={`/booking/hotel/${hotel.id}`}>
                        <Button>Book Now</Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Hotels;
