import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Calendar, Users, CreditCard, Check } from "lucide-react";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

interface BookingItem {
  id: string;
  title?: string;
  name?: string;
  price: number;
  duration_days?: number;
  price_per_night?: number;
  image_url?: string;
  departure_city?: string;
  arrival_city?: string;
}

const Booking = () => {
  const { type, id } = useParams<{ type: string; id: string }>();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [item, setItem] = useState<BookingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    startDate: "",
    endDate: "",
    guests: 1,
  });
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    fetchItem();
  }, [type, id]);

  const fetchItem = async () => {
    if (!type || !id) return;

    let data: BookingItem | null = null;

    if (type === "tour") {
      const { data: tourData, error } = await supabase
        .from("tour_packages")
        .select("*")
        .eq("id", id)
        .single();
      if (!error && tourData) {
        data = tourData;
      }
    } else if (type === "hotel") {
      const { data: hotelData, error } = await supabase
        .from("hotels")
        .select("*")
        .eq("id", id)
        .single();
      if (!error && hotelData) {
        data = {
          id: hotelData.id,
          name: hotelData.name,
          price: hotelData.price_per_night,
          price_per_night: hotelData.price_per_night,
          image_url: hotelData.image_url,
        };
      }
    } else if (type === "flight") {
      const { data: flightData, error } = await supabase
        .from("flights")
        .select("*")
        .eq("id", id)
        .single();
      if (!error && flightData) {
        data = {
          id: flightData.id,
          name: `${flightData.departure_city} to ${flightData.arrival_city}`,
          price: flightData.price,
          departure_city: flightData.departure_city,
          arrival_city: flightData.arrival_city,
        };
      }
    }

    if (data) {
      setItem(data);
    }
    setLoading(false);
  };

  const calculateTotal = () => {
    if (!item) return 0;

    if (type === "tour") {
      return (item.price || 0) * formData.guests;
    } else if (type === "hotel" && formData.startDate && formData.endDate) {
      const nights = Math.ceil(
        (new Date(formData.endDate).getTime() - new Date(formData.startDate).getTime()) /
          (1000 * 60 * 60 * 24)
      );
      return (item.price_per_night || 0) * nights * formData.guests;
    } else if (type === "flight") {
      return (item.price || 0) * formData.guests;
    }
    return 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to make a booking.",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    if (!formData.startDate) {
      toast({
        title: "Missing Information",
        description: "Please select a start date.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    const totalAmount = calculateTotal();

    // Store booking data in session storage for payment page
    sessionStorage.setItem(
      "pendingBooking",
      JSON.stringify({
        userId: user.id,
        bookingType: type,
        referenceId: id,
        startDate: formData.startDate,
        endDate: formData.endDate || formData.startDate,
        guests: formData.guests,
        totalAmount,
        itemName: item?.title || item?.name,
        itemImage: item?.image_url,
      })
    );

    navigate("/payment");
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen pt-24 flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </Layout>
    );
  }

  if (!item) {
    return (
      <Layout>
        <div className="min-h-screen pt-24 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground mb-2">Item Not Found</h2>
            <p className="text-muted-foreground">The item you're looking for doesn't exist.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen pt-24 pb-12 bg-background">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-8">
            Complete Your Booking
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Booking Form */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Booking Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="startDate" className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {type === "flight" ? "Travel Date" : "Check-in / Start Date"}
                        </Label>
                        <Input
                          id="startDate"
                          type="date"
                          value={formData.startDate}
                          onChange={(e) =>
                            setFormData({ ...formData, startDate: e.target.value })
                          }
                          min={new Date().toISOString().split("T")[0]}
                          required
                        />
                      </div>

                      {type === "hotel" && (
                        <div className="space-y-2">
                          <Label htmlFor="endDate" className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            Check-out Date
                          </Label>
                          <Input
                            id="endDate"
                            type="date"
                            value={formData.endDate}
                            onChange={(e) =>
                              setFormData({ ...formData, endDate: e.target.value })
                            }
                            min={formData.startDate || new Date().toISOString().split("T")[0]}
                            required
                          />
                        </div>
                      )}

                      <div className="space-y-2">
                        <Label htmlFor="guests" className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          {type === "flight" ? "Passengers" : "Guests"}
                        </Label>
                        <Input
                          id="guests"
                          type="number"
                          min={1}
                          max={10}
                          value={formData.guests}
                          onChange={(e) =>
                            setFormData({ ...formData, guests: parseInt(e.target.value) || 1 })
                          }
                        />
                      </div>
                    </div>

                    {!user && (
                      <div className="p-4 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          You need to{" "}
                          <button
                            type="button"
                            onClick={() => navigate("/auth")}
                            className="text-primary font-semibold hover:underline"
                          >
                            log in
                          </button>{" "}
                          to complete your booking.
                        </p>
                      </div>
                    )}

                    <Button
                      type="submit"
                      className="w-full btn-hero"
                      disabled={submitting}
                    >
                      <CreditCard className="w-5 h-5 mr-2" />
                      {submitting ? "Processing..." : "Proceed to Payment"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Booking Summary */}
            <div>
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle>Booking Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.title || item.name}
                      className="w-full h-40 object-cover rounded-lg"
                    />
                  )}
                  <h3 className="font-serif font-bold text-lg">
                    {item.title || item.name}
                  </h3>
                  
                  {type === "flight" && item.departure_city && (
                    <p className="text-sm text-muted-foreground">
                      {item.departure_city} → {item.arrival_city}
                    </p>
                  )}

                  {type === "tour" && item.duration_days && (
                    <p className="text-sm text-muted-foreground">
                      {item.duration_days} Days Tour
                    </p>
                  )}

                  <div className="border-t border-border pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {type === "hotel" ? "Price per night" : "Price per person"}
                      </span>
                      <span className="font-medium">
                        ${(item.price || item.price_per_night || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {type === "flight" ? "Passengers" : "Guests"}
                      </span>
                      <span className="font-medium">{formData.guests}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
                      <span>Total</span>
                      <span className="text-primary">${calculateTotal().toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-4">
                    {["Free cancellation", "Instant confirmation", "Best price guarantee"].map(
                      (feature) => (
                        <div key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 text-secondary" />
                          {feature}
                        </div>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Booking;
