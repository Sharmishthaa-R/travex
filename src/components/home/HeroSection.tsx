import { Link } from "react-router-dom";
import { Search, MapPin, Calendar, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/hero-travel.jpg";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Beautiful tropical destination"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/60" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 pt-20">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif font-bold mb-6 animate-fade-in">
            Discover Your Next
            <span className="block gradient-text">Adventure</span>
          </h1>
          <p className="text-lg md:text-xl text-white/90 mb-10 max-w-2xl mx-auto animate-slide-up">
            Explore breathtaking destinations, book unforgettable experiences, 
            and create memories that last a lifetime.
          </p>

          {/* Search Box */}
          <div className="glass rounded-2xl p-4 md:p-6 max-w-4xl mx-auto animate-slide-up">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Destination */}
              <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
                <MapPin className="w-5 h-5 text-primary" />
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">Where to?</p>
                  <input
                    type="text"
                    placeholder="Search destinations"
                    className="text-sm text-foreground font-medium bg-transparent outline-none w-full"
                  />
                </div>
              </div>

              {/* Date */}
              <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
                <Calendar className="w-5 h-5 text-primary" />
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">When?</p>
                  <input
                    type="text"
                    placeholder="Select dates"
                    className="text-sm text-foreground font-medium bg-transparent outline-none w-full"
                  />
                </div>
              </div>

              {/* Guests */}
              <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3">
                <Users className="w-5 h-5 text-primary" />
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">Travelers</p>
                  <input
                    type="text"
                    placeholder="Add guests"
                    className="text-sm text-foreground font-medium bg-transparent outline-none w-full"
                  />
                </div>
              </div>

              {/* Search Button */}
              <Link to="/tours">
                <Button className="w-full h-full min-h-[56px] btn-hero">
                  <Search className="w-5 h-5 mr-2" />
                  Search
                </Button>
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap justify-center gap-8 md:gap-16 mt-16 animate-fade-in">
            {[
              { value: "500+", label: "Destinations" },
              { value: "10K+", label: "Happy Travelers" },
              { value: "200+", label: "Tour Packages" },
              { value: "4.9", label: "Rating" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl md:text-4xl font-bold text-white">{stat.value}</p>
                <p className="text-sm text-white/70 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <div className="w-8 h-12 border-2 border-white/50 rounded-full flex justify-center pt-2">
          <div className="w-1.5 h-3 bg-white/50 rounded-full animate-pulse" />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
