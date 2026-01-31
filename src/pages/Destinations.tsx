import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MapPin, Search } from "lucide-react";
import Layout from "@/components/layout/Layout";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

interface Destination {
  id: string;
  name: string;
  country: string;
  description: string;
  image_url: string;
  featured: boolean;
}

const Destinations = () => {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchDestinations();
  }, []);

  const fetchDestinations = async () => {
    const { data, error } = await supabase
      .from("destinations")
      .select("*")
      .order("featured", { ascending: false });

    if (!error && data) {
      setDestinations(data);
    }
    setLoading(false);
  };

  const filteredDestinations = destinations.filter(
    (dest) =>
      dest.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dest.country.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Layout>
      <div className="min-h-screen pt-24 pb-12 bg-background">
        {/* Header */}
        <div className="bg-gradient-to-r from-accent to-primary py-16">
          <div className="container mx-auto px-4 text-center text-white">
            <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4">
              Destinations
            </h1>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">
              Explore our handpicked collection of breathtaking destinations around the world
            </p>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          {/* Search */}
          <div className="relative max-w-md mx-auto mb-12">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search destinations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Destinations Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-80 animate-pulse bg-muted rounded-2xl" />
              ))}
            </div>
          ) : filteredDestinations.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">No destinations found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredDestinations.map((destination) => (
                <Link
                  key={destination.id}
                  to={`/tours?destination=${destination.id}`}
                  className="travel-card group"
                >
                  <div className="relative h-80 overflow-hidden">
                    <img
                      src={destination.image_url || "/placeholder.svg"}
                      alt={destination.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      <div className="flex items-center gap-2 text-white/80 text-sm mb-2">
                        <MapPin className="w-4 h-4" />
                        <span>{destination.country}</span>
                      </div>
                      <h3 className="text-2xl font-serif font-bold text-white mb-2">
                        {destination.name}
                      </h3>
                      <p className="text-white/80 text-sm line-clamp-2">
                        {destination.description}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Destinations;
