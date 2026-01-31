import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Users, Star, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  destinations?: {
    name: string;
    country: string;
  };
}

const FeaturedTours = () => {
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);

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
      .eq("featured", true)
      .limit(3);

    if (!error && data) {
      setTours(data);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <section className="py-20 bg-sand">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="travel-card h-96 animate-pulse bg-muted" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 bg-sand">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <p className="text-primary font-semibold mb-2">CURATED EXPERIENCES</p>
          <h2 className="section-heading">Popular Tour Packages</h2>
          <p className="text-muted-foreground mt-4 max-w-2xl mx-auto">
            Choose from our most loved tour packages designed to give you the best travel experience
          </p>
        </div>

        {/* Tours Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {tours.map((tour, index) => (
            <div
              key={tour.id}
              className="travel-card bg-card"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={tour.image_url || "/placeholder.svg"}
                  alt={tour.title}
                  className="w-full h-full object-cover"
                />
                <Badge className="absolute top-4 left-4 badge-featured">
                  Featured
                </Badge>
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

        {/* View All Button */}
        <div className="text-center mt-12">
          <Link to="/tours">
            <Button variant="outline" size="lg" className="group">
              Explore All Tours
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedTours;
