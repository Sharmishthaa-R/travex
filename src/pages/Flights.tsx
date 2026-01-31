import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plane, Clock, Search, ArrowRight } from "lucide-react";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

interface Flight {
  id: string;
  airline: string;
  departure_city: string;
  arrival_city: string;
  departure_time: string;
  arrival_time: string;
  price: number;
  available_seats: number;
}

const Flights = () => {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("price");

  useEffect(() => {
    fetchFlights();
  }, []);

  const fetchFlights = async () => {
    const { data, error } = await supabase
      .from("flights")
      .select("*")
      .order("departure_time", { ascending: true });

    if (!error && data) {
      setFlights(data);
    }
    setLoading(false);
  };

  const filteredFlights = flights
    .filter((flight) =>
      flight.departure_city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      flight.arrival_city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      flight.airline.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "price":
          return a.price - b.price;
        case "departure":
          return new Date(a.departure_time).getTime() - new Date(b.departure_time).getTime();
        case "duration":
          const durationA = new Date(a.arrival_time).getTime() - new Date(a.departure_time).getTime();
          const durationB = new Date(b.arrival_time).getTime() - new Date(b.departure_time).getTime();
          return durationA - durationB;
        default:
          return 0;
      }
    });

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const calculateDuration = (departure: string, arrival: string) => {
    const diff = new Date(arrival).getTime() - new Date(departure).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  return (
    <Layout>
      <div className="min-h-screen pt-24 pb-12 bg-background">
        {/* Header */}
        <div className="bg-gradient-to-r from-ocean to-sage py-16">
          <div className="container mx-auto px-4 text-center text-white">
            <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4">
              Flights
            </h1>
            <p className="text-lg text-white/90 max-w-2xl mx-auto">
              Find the best deals on flights to your dream destination
            </p>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search cities or airlines..."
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
                <SelectItem value="price">Price</SelectItem>
                <SelectItem value="departure">Departure Time</SelectItem>
                <SelectItem value="duration">Duration</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Flights List */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-32 animate-pulse bg-muted rounded-xl" />
              ))}
            </div>
          ) : filteredFlights.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">No flights found matching your criteria.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFlights.map((flight) => (
                <div
                  key={flight.id}
                  className="bg-card rounded-xl p-6 shadow-soft hover:shadow-card transition-shadow"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    {/* Airline */}
                    <div className="flex items-center gap-4 min-w-[150px]">
                      <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                        <Plane className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{flight.airline}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(flight.departure_time)}
                        </p>
                      </div>
                    </div>

                    {/* Route */}
                    <div className="flex-1 flex items-center justify-center gap-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">
                          {formatTime(flight.departure_time)}
                        </p>
                        <p className="text-sm text-muted-foreground">{flight.departure_city}</p>
                      </div>
                      <div className="flex-1 flex items-center gap-2 max-w-[200px]">
                        <div className="flex-1 h-px bg-border" />
                        <div className="flex flex-col items-center">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <p className="text-xs text-muted-foreground">
                            {calculateDuration(flight.departure_time, flight.arrival_time)}
                          </p>
                        </div>
                        <div className="flex-1 h-px bg-border" />
                        <ArrowRight className="w-4 h-4 text-primary" />
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-foreground">
                          {formatTime(flight.arrival_time)}
                        </p>
                        <p className="text-sm text-muted-foreground">{flight.arrival_city}</p>
                      </div>
                    </div>

                    {/* Price & Book */}
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-2xl font-bold text-primary">
                          ${flight.price.toLocaleString()}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {flight.available_seats} seats left
                        </p>
                      </div>
                      <Link to={`/booking/flight/${flight.id}`}>
                        <Button>Select</Button>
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

export default Flights;
