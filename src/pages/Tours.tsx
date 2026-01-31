import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Clock, Users, Star, Search, Filter } from "lucide-react";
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

interface TourPackage {
  id: string;
  title: string;
  description: string;
  duration_days: number;
  price: number;
  image_url: string;
  included: string[];
  max_group_size: number;
  featured: boolean;
  destinations?: {
    name: string;
    country: string;
  };
}

const Tours = () => {
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  useEffect(() => {
    fetchTours();
  }, []);

  const fetchTours = async () => {
    const { data, error } = await supabase
      .from("tour_packages")
      .select(`
        *,
        destinations (name, country)
      `)
      .order("featured", { ascending: false });

    if (!error && data) {
      setTours(data);
    }
    setLoading(false);
  };

  const filteredTours = tours
    .filter((tour) =>
      tour.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tour.description?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "price-low":
          return a.price - b.price;
        case "price-high":
          return b.price - a.price;
        case "duration":
          return a.duration_days - b.duration_days;
        default:
          return b.featured ? 1 : -1;
      }
    });

  return (
    <Layout>
      <div className="min-h-screen pt-24 pb-12 bg-background">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary to-coral-dark py-16">
          <div className="container mx-auto px-4 text-center text-white">
            <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4">
              Tour Packages
            </h1>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">
              Discover our curated collection of unforgettable travel experiences
            </p>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search tours..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-4">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="featured">Featured</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                  <SelectItem value="duration">Duration</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tours Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="travel-card h-96 animate-pulse bg-muted" />
              ))}
            </div>
          ) : filteredTours.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">No tours found matching your criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredTours.map((tour) => (
                <div key={tour.id} className="travel-card bg-card">
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={tour.image_url || "/placeholder.svg"}
                      alt={tour.title}
                      className="w-full h-full object-cover"
                    />
                    {tour.featured && (
                      <Badge className="absolute top-4 left-4 badge-featured">
                        Featured
                      </Badge>
                    )}
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {tour.duration_days} Days
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        Max {tour.max_group_size}
                      </span>
                      <span className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-accent fill-accent" />
                        4.8
                      </span>
                    </div>
                    <h3 className="text-xl font-serif font-bold text-foreground mb-2">
                      {tour.title}
                    </h3>
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                      {tour.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {tour.included?.slice(0, 3).map((item) => (
                        <Badge key={item} variant="secondary" className="text-xs">
                          {item}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <div>
                        <p className="text-sm text-muted-foreground">Starting from</p>
                        <p className="text-2xl font-bold text-primary">
                          ${tour.price.toLocaleString()}
                        </p>
                      </div>
                      <Link to={`/booking/tour/${tour.id}`}>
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

export default Tours;
