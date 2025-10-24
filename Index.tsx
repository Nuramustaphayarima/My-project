import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Ambulance, Shield, Navigation, AlertCircle } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary">
      <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary rounded-lg">
                <Ambulance className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold">Ambulance Call System</span>
            </div>
            <Button onClick={() => navigate("/auth")}>Get Started</Button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center space-y-8 mb-16">
          <h1 className="text-5xl font-bold tracking-tight">
            Emergency Response
            <span className="block text-primary mt-2">At Your Fingertips</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Fast, reliable emergency medical services. Get help when you need it most with our 
            integrated ambulance dispatch system.
          </p>
          <div className="flex gap-4 justify-center">
            <Button size="lg" variant="emergency" onClick={() => navigate("/auth")}>
              <AlertCircle className="mr-2 h-5 w-5" />
              Emergency Call
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate("/auth")}>
              Sign In
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <div className="p-6 rounded-lg border bg-card space-y-3 text-center hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Quick Emergency Reporting</h3>
            <p className="text-muted-foreground">
              Report emergencies instantly with automatic location tracking and photo capture
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-card space-y-3 text-center hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center mx-auto">
              <Navigation className="h-6 w-6 text-accent" />
            </div>
            <h3 className="text-xl font-semibold">Real-time GPS Navigation</h3>
            <p className="text-muted-foreground">
              Drivers receive precise location data with integrated Google Maps navigation
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-card space-y-3 text-center hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 bg-success/10 rounded-full flex items-center justify-center mx-auto">
              <Shield className="h-6 w-6 text-success" />
            </div>
            <h3 className="text-xl font-semibold">Dispatch Coordination</h3>
            <p className="text-muted-foreground">
              Admin panel for efficient driver assignment and emergency management
            </p>
          </div>
        </div>

        <div className="mt-20 p-8 rounded-lg bg-primary/5 border border-primary/20 text-center">
          <h2 className="text-2xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-muted-foreground mb-6">
            Create your account today and join our emergency response network
          </p>
          <Button size="lg" onClick={() => navigate("/auth")}>
            Sign Up Now
          </Button>
        </div>
      </main>

      <footer className="border-t mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-muted-foreground">
          <p>© 2024 Ambulance Call System. Saving lives through technology.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
