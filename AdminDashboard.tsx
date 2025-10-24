import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Ambulance, LogOut, MapPin, Phone, User as UserIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AdminDashboardProps {
  user: User;
}

const AdminDashboard = ({ user }: AdminDashboardProps) => {
  const { toast } = useToast();
  const [emergencies, setEmergencies] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEmergencies();
    fetchDrivers();
    
    // Subscribe to new emergencies
    const channel = supabase
      .channel('emergencies-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'emergencies'
        },
        () => fetchEmergencies()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchEmergencies = async () => {
    try {
      const { data, error } = await supabase
        .from("emergencies")
        .select(`
          *,
          profiles:user_id (full_name, email, phone)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setEmergencies(data || []);
    } catch (error) {
      console.error("Error fetching emergencies:", error);
    }
  };

  const fetchDrivers = async () => {
    try {
      const { data, error } = await supabase
        .from("drivers")
        .select(`
          *,
          profiles:user_id (full_name, email, phone)
        `)
        .eq("is_available", true);

      if (error) throw error;
      setDrivers(data || []);
    } catch (error) {
      console.error("Error fetching drivers:", error);
    }
  };

  const assignDriver = async (emergencyId: string, driverId: string) => {
    setLoading(true);
    try {
      // Create assignment
      const { error: assignError } = await supabase
        .from("assignments")
        .insert({
          emergency_id: emergencyId,
          driver_id: driverId,
        });

      if (assignError) throw assignError;

      // Update emergency status
      const { error: updateError } = await supabase
        .from("emergencies")
        .update({ status: "assigned" })
        .eq("id", emergencyId);

      if (updateError) throw updateError;

      toast({
        title: "Driver assigned!",
        description: "Driver has been notified of the emergency.",
      });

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
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-lg">
              <Ambulance className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">Dispatch Coordinator</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Total Emergencies</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{emergencies.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-warning">
                {emergencies.filter(e => e.status === "pending").length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Available Drivers</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-success">{drivers.length}</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Emergency Requests</CardTitle>
            <CardDescription>Manage and assign drivers to emergencies</CardDescription>
          </CardHeader>
          <CardContent>
            {emergencies.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No emergency requests</p>
            ) : (
              <div className="space-y-4">
                {emergencies.map((emergency) => (
                  <div key={emergency.id} className="p-4 border rounded-lg space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <UserIcon className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{emergency.profiles?.full_name}</span>
                          <Badge className={getStatusColor(emergency.status)}>
                            {emergency.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{emergency.profiles?.email}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(emergency.created_at).toLocaleString()}
                      </p>
                    </div>

                    <p className="text-sm">{emergency.description}</p>

                    {emergency.address && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {emergency.address}
                      </p>
                    )}

                    {emergency.location && (
                      <p className="text-xs text-muted-foreground">
                        📍 Lat: {emergency.location.lat.toFixed(4)}, Lng: {emergency.location.lng.toFixed(4)}
                      </p>
                    )}

                    {emergency.profiles?.phone && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {emergency.profiles.phone}
                      </p>
                    )}

                    {emergency.status === "pending" && drivers.length > 0 && (
                      <div className="flex gap-2 items-center pt-2">
                        <Select onValueChange={(value) => assignDriver(emergency.id, value)}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Assign a driver" />
                          </SelectTrigger>
                          <SelectContent>
                            {drivers.map((driver) => (
                              <SelectItem key={driver.id} value={driver.id}>
                                {driver.profiles?.full_name} - {driver.vehicle_type}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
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

export default AdminDashboard;
