import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Ambulance, MapPin, Phone, Camera, LogOut, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface UserDashboardProps {
  user: User;
}

const UserDashboard = ({ user }: UserDashboardProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState("");
  const [emergencies, setEmergencies] = useState<any[]>([]);

  useEffect(() => {
    fetchEmergencies();
  }, []);

  const fetchEmergencies = async () => {
    try {
      const { data, error } = await supabase
        .from("emergencies")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setEmergencies(data || []);
    } catch (error) {
      console.error("Error fetching emergencies:", error);
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      toast({
        title: "Getting location...",
        description: "Please allow location access",
      });

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setLocation(loc);
          toast({
            title: "Location captured!",
            description: `Lat: ${loc.lat.toFixed(4)}, Lng: ${loc.lng.toFixed(4)}`,
          });
        },
        (error) => {
          toast({
            variant: "destructive",
            title: "Location error",
            description: "Could not get your location. Please enable location services.",
          });
        }
      );
    } else {
      toast({
        variant: "destructive",
        title: "Not supported",
        description: "Geolocation is not supported by your browser.",
      });
    }
  };

  const handleSubmitEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!location) {
      toast({
        variant: "destructive",
        title: "Location required",
        description: "Please capture your location before submitting",
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from("emergencies").insert({
        user_id: user.id,
        description,
        location,
        address,
        status: "pending",
      });

      if (error) throw error;

      toast({
        title: "Emergency submitted!",
        description: "Help is on the way. Stay safe!",
      });

      setDescription("");
      setAddress("");
      setLocation(null);
      fetchEmergencies();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-warning";
      case "assigned": return "bg-accent";
      case "in_progress": return "bg-primary";
      case "completed": return "bg-success";
      default: return "bg-muted";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-lg">
              <Ambulance className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Emergency Dashboard</h1>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>

        <Card className="border-primary/20 shadow-lg">
          <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent">
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-primary" />
              Report Emergency
            </CardTitle>
            <CardDescription>Submit your emergency request with location</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmitEmergency} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="description">What happened?</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the emergency situation..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address (Optional)</Label>
                <Input
                  id="address"
                  placeholder="Street address or landmark"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={getCurrentLocation}
                  className="flex-1"
                >
                  <MapPin className="h-4 w-4 mr-2" />
                  {location ? "Location Captured ✓" : "Capture Location"}
                </Button>
              </div>

              {location && (
                <div className="p-3 bg-success/10 rounded-lg border border-success/20">
                  <p className="text-sm text-success-foreground">
                    Location: {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                  </p>
                </div>
              )}

              <Button type="submit" className="w-full" variant="emergency" disabled={loading}>
                <Phone className="h-4 w-4 mr-2" />
                {loading ? "Submitting..." : "Call for Help Now"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your Emergency Requests</CardTitle>
            <CardDescription>Track your emergency request status</CardDescription>
          </CardHeader>
          <CardContent>
            {emergencies.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No emergency requests yet</p>
            ) : (
              <div className="space-y-3">
                {emergencies.map((emergency) => (
                  <div key={emergency.id} className="p-4 border rounded-lg space-y-2">
                    <div className="flex justify-between items-start">
                      <p className="font-medium">{emergency.description}</p>
                      <Badge className={getStatusColor(emergency.status)}>
                        {emergency.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {new Date(emergency.created_at).toLocaleString()}
                    </p>
                    {emergency.address && (
                      <p className="text-sm text-muted-foreground">📍 {emergency.address}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UserDashboard;
