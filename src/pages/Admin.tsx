import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Package,
  Calendar,
  MessageSquare,
  Plus,
  Trash2,
  Edit2,
  Reply,
  ChevronRight,
  LayoutDashboard,
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

// Interfaces
interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  phone: string | null;
}

interface TourPackage {
  id: string;
  title: string;
  description: string | null;
  duration_days: number;
  price: number;
  image_url: string | null;
  featured: boolean;
}

interface Booking {
  id: string;
  booking_type: string;
  start_date: string;
  total_amount: number;
  status: string;
  guests: number;
  created_at: string;
  profiles?: {
    full_name: string | null;
  };
}

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  admin_reply: string | null;
  created_at: string;
  profiles?: {
    full_name: string | null;
  };
}

const Admin = () => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  
  // Data states
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  
  // Stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalBookings: 0,
    totalRevenue: 0,
    pendingReviews: 0,
  });
  
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(() => {
          checkAdminAccess(session.user.id);
        }, 0);
      } else {
        navigate("/auth");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        checkAdminAccess(session.user.id);
      } else {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const checkAdminAccess = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .single();

    if (data) {
      setIsAdmin(true);
      fetchAllData();
    } else {
      toast({
        title: "Access Denied",
        description: "You don't have admin privileges.",
        variant: "destructive",
      });
      navigate("/dashboard");
    }
    setLoading(false);
  };

  const fetchAllData = async () => {
    // Fetch profiles
    const { data: profilesData } = await supabase.from("profiles").select("*");
    if (profilesData) setProfiles(profilesData);

    // Fetch tours
    const { data: toursData } = await supabase.from("tour_packages").select("*").order("created_at", { ascending: false });
    if (toursData) setTours(toursData);

    // Fetch bookings
    const { data: bookingsData } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });
    if (bookingsData) {
      const bookingsWithProfiles = await Promise.all(
        bookingsData.map(async (booking) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name")
            .eq("user_id", booking.user_id)
            .single();
          return { ...booking, profiles: profile || { full_name: null } };
        })
      );
      setBookings(bookingsWithProfiles);
    }

    // Fetch reviews
    const { data: reviewsData } = await supabase
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false });
    if (reviewsData) {
      const reviewsWithProfiles = await Promise.all(
        reviewsData.map(async (review) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name")
            .eq("user_id", review.user_id)
            .single();
          return { ...review, profiles: profile || { full_name: null } };
        })
      );
      setReviews(reviewsWithProfiles);
    }

    // Calculate stats
    const totalRevenue = bookingsData?.reduce((sum, b) => sum + Number(b.total_amount), 0) || 0;
    const pendingReviews = reviewsData?.filter((r) => !r.admin_reply).length || 0;

    setStats({
      totalUsers: profilesData?.length || 0,
      totalBookings: bookingsData?.length || 0,
      totalRevenue,
      pendingReviews,
    });
  };

  const updateBookingStatus = async (bookingId: string, status: "pending" | "confirmed" | "completed" | "cancelled") => {
    const { error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", bookingId);

    if (error) {
      toast({ title: "Error", description: "Failed to update booking status", variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Booking status updated" });
      fetchAllData();
    }
  };

  const replyToReview = async (reviewId: string, reply: string) => {
    const { error } = await supabase
      .from("reviews")
      .update({ admin_reply: reply })
      .eq("id", reviewId);

    if (error) {
      toast({ title: "Error", description: "Failed to send reply", variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Reply sent successfully" });
      fetchAllData();
    }
  };

  const deleteTour = async (tourId: string) => {
    const { error } = await supabase.from("tour_packages").delete().eq("id", tourId);

    if (error) {
      toast({ title: "Error", description: "Failed to delete tour", variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Tour deleted successfully" });
      fetchAllData();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed": return "bg-secondary text-secondary-foreground";
      case "pending": return "bg-accent text-accent-foreground";
      case "cancelled": return "bg-destructive text-destructive-foreground";
      case "completed": return "bg-sage text-white";
      default: return "bg-muted text-muted-foreground";
    }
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

  if (!isAdmin) {
    return null;
  }

  return (
    <Layout>
      <div className="min-h-screen pt-24 pb-12 bg-background">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground">
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground mt-2">
              Manage your travel platform
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[
              { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-primary" },
              { label: "Total Bookings", value: stats.totalBookings, icon: Calendar, color: "text-secondary" },
              { label: "Total Revenue", value: `$${stats.totalRevenue.toLocaleString()}`, icon: Package, color: "text-accent" },
              { label: "Pending Reviews", value: stats.pendingReviews, icon: MessageSquare, color: "text-coral" },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.label}</p>
                      <p className="text-2xl font-bold">{stat.value}</p>
                    </div>
                    <stat.icon className={`w-8 h-8 ${stat.color}`} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-card mb-6">
              <TabsTrigger value="overview">
                <LayoutDashboard className="w-4 h-4 mr-2" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="users">
                <Users className="w-4 h-4 mr-2" />
                Users
              </TabsTrigger>
              <TabsTrigger value="tours">
                <Package className="w-4 h-4 mr-2" />
                Tours
              </TabsTrigger>
              <TabsTrigger value="bookings">
                <Calendar className="w-4 h-4 mr-2" />
                Bookings
              </TabsTrigger>
              <TabsTrigger value="reviews">
                <MessageSquare className="w-4 h-4 mr-2" />
                Reviews
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Bookings */}
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Bookings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {bookings.slice(0, 5).map((booking) => (
                        <div key={booking.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <div>
                            <p className="font-medium">{booking.profiles?.full_name || "Guest"}</p>
                            <p className="text-sm text-muted-foreground capitalize">{booking.booking_type}</p>
                          </div>
                          <Badge className={getStatusColor(booking.status)}>{booking.status}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Reviews */}
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Reviews</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {reviews.slice(0, 5).map((review) => (
                        <div key={review.id} className="p-3 bg-muted rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-medium">{review.profiles?.full_name || "Anonymous"}</p>
                            <div className="flex items-center gap-1">
                              {"⭐".repeat(review.rating)}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">{review.comment}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Users Tab */}
            <TabsContent value="users">
              <Card>
                <CardHeader>
                  <CardTitle>User Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left p-3 text-muted-foreground font-medium">Name</th>
                          <th className="text-left p-3 text-muted-foreground font-medium">Phone</th>
                          <th className="text-left p-3 text-muted-foreground font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profiles.map((profile) => (
                          <tr key={profile.id} className="border-b border-border">
                            <td className="p-3">{profile.full_name || "Not set"}</td>
                            <td className="p-3">{profile.phone || "Not set"}</td>
                            <td className="p-3">
                              <Button variant="ghost" size="sm">
                                <ChevronRight className="w-4 h-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tours Tab */}
            <TabsContent value="tours">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Tour Packages</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {tours.map((tour) => (
                      <div key={tour.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                        <div className="flex items-center gap-4">
                          {tour.image_url && (
                            <img src={tour.image_url} alt={tour.title} className="w-16 h-16 object-cover rounded-lg" />
                          )}
                          <div>
                            <h4 className="font-semibold">{tour.title}</h4>
                            <p className="text-sm text-muted-foreground">
                              {tour.duration_days} days • ${tour.price}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {tour.featured && <Badge>Featured</Badge>}
                          <Button variant="ghost" size="sm" onClick={() => deleteTour(tour.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Bookings Tab */}
            <TabsContent value="bookings">
              <Card>
                <CardHeader>
                  <CardTitle>All Bookings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {bookings.map((booking) => (
                      <div key={booking.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 border border-border rounded-lg gap-4">
                        <div>
                          <p className="font-semibold">{booking.profiles?.full_name || "Guest"}</p>
                          <p className="text-sm text-muted-foreground">
                            {booking.booking_type} • {new Date(booking.start_date).toLocaleDateString()} • {booking.guests} guest(s)
                          </p>
                          <p className="text-lg font-bold text-primary">${booking.total_amount}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select value={booking.status} onValueChange={(value) => updateBookingStatus(booking.id, value as "pending" | "confirmed" | "completed" | "cancelled")}>
                            <SelectTrigger className="w-[150px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="confirmed">Confirmed</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Reviews Tab */}
            <TabsContent value="reviews">
              <Card>
                <CardHeader>
                  <CardTitle>Customer Reviews</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <div key={review.id} className="p-4 border border-border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className="font-semibold">{review.profiles?.full_name || "Anonymous"}</p>
                            <div className="flex items-center gap-1 text-sm text-accent">
                              {"⭐".repeat(review.rating)}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {new Date(review.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <p className="text-muted-foreground mb-4">{review.comment}</p>
                        
                        {review.admin_reply ? (
                          <div className="bg-muted p-3 rounded-lg">
                            <p className="text-sm font-medium text-primary mb-1">Admin Reply:</p>
                            <p className="text-sm text-muted-foreground">{review.admin_reply}</p>
                          </div>
                        ) : (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Reply className="w-4 h-4 mr-2" />
                                Reply
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Reply to Review</DialogTitle>
                              </DialogHeader>
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const formData = new FormData(e.currentTarget);
                                  const reply = formData.get("reply") as string;
                                  if (reply) {
                                    replyToReview(review.id, reply);
                                  }
                                }}
                                className="space-y-4"
                              >
                                <div>
                                  <Label htmlFor="reply">Your Reply</Label>
                                  <Textarea
                                    id="reply"
                                    name="reply"
                                    placeholder="Type your reply here..."
                                    className="mt-2"
                                    required
                                  />
                                </div>
                                <Button type="submit">Send Reply</Button>
                              </form>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </Layout>
  );
};

export default Admin;
