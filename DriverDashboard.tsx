import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Ambulance, LogOut, MapPin, Phone, Navigation } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DriverDashboardProps {
  user: User;
}

const DriverDashboard = ({ user }: DriverDashboardProps) => {
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [driverId, setDriverId] = useState<string | null>(null);
  const [vehicleType, setVehicleType] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");

  useEffect(() => {
    fetchDriverProfile();
  }, [user]);

  useEffect(() => {
    if (driverId) {
      fetchAssignments();

      // Subscribe to new assignments
      const channel = supabase
        .channel('assignments-changes')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'assignments',
            filter: `driver_id=eq.${driverId}`
          },
          () => {
            fetchAssignments();
            toast({
              title: "New Emergency Assignment!",
              description: "You have been assigned to a new emergency.",
            });
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [driverId]);

  const fetchDriverProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("drivers")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      
      if (data) {
        setDriverId(data.id);
        setVehicleType(data.vehicle_type || "");
        setVehicleNumber(data.vehicle_number || "");
      }
    } catch (error) {
      console.error("Error fetching driver profile:", error);
    }
  };

  const fetchAssignments = async () => {
    if (!driverId) return;

    try {
      const { data, error } = await supabase
        .from("assignments")
        .select(`
          *,
          emergencies (
            *,
            profiles:user_id (full_name, email, phone)
          )
        `)
        .eq("driver_id", driverId)
        .order("assigned_at", { ascending: false });

      if (error) throw error;
      setAssignments(data || []);
    } catch (error) {
      console.error("Error fetching assignments:", error);
    }
  };

  const updateAssignmentStatus = async (assignmentId: string, status: string, emergencyId: string) => {
    try {
      const updates: any = {};
      
      if (status === "accepted") {
        updates.accepted_at = new Date().toISOString();
      } else if (status === "completed") {
        updates.completed_at = new Date().toISOString();
      }

      const { error: assignmentError } = await supabase
        .from("assignments")
        .update(updates)
        .eq("id", assignmentId);

      if (assignmentError) throw assignmentError;

      const emergencyStatus = status === "completed" ? "completed" : "in_progress";
      const { error: emergencyError } = await supabase
        .from("emergencies")
        .update({ status: emergencyStatus })
        .eq("id", emergencyId);

      if (emergencyError) throw emergencyError;

      toast({
        title: "Status updated",
        description: `Emergency marked as ${status}`,
      });

      fetchAssignments();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const openInGoogleMaps = (lat: number, lng: number) => {
    window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const updateVehicleInfo = async () => {
    if (!driverId) return;

    try {
      const { error } = await supabase
        .from("drivers")
        .update({
          vehicle_type: vehicleType,
          vehicle_number: vehicleNumber,
        })
        .eq("id", driverId);

      if (error) throw error;

      toast({
        title: "Vehicle info updated",
        description: "Your vehicle information has been saved.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-lg">
              <Ambulance className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Driver Dashboard</h1>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Vehicle Information</CardTitle>
            <CardDescription>Update your ambulance details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vehicle-type">Vehicle Type</Label>
                <Input
                  id="vehicle-type"
                  placeholder="e.g., Type A Ambulance"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicle-number">Vehicle Number</Label>
                <Input
                  id="vehicle-number"
                  placeholder="e.g., AMB-001"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={updateVehicleInfo}>Save Vehicle Info</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Assigned Emergencies</CardTitle>
            <CardDescription>Respond to emergency calls</CardDescription>
          </CardHeader>
          <CardContent>
            {assignments.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No assignments yet. Waiting for dispatch...
              </p>
            ) : (
              <div className="space-y-4">
                {assignments.map((assignment) => (
                  <div key={assignment.id} className="p-4 border rounded-lg space-y-3 bg-card">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {assignment.emergencies?.profiles?.full_name}
                          </span>
                          <Badge className="bg-primary">
                            {assignment.emergencies?.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {assignment.emergencies?.profiles?.email}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(assignment.assigned_at).toLocaleString()}
                      </p>
                    </div>

                    <p className="text-sm">{assignment.emergencies?.description}</p>

                    {assignment.emergencies?.address && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {assignment.emergencies.address}
                      </p>
                    )}

                    {assignment.emergencies?.location && (
                      <div className="flex gap-2 items-center">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            openInGoogleMaps(
                              assignment.emergencies.location.lat,
                              assignment.emergencies.location.lng
                            )
                          }
                        >
                          <Navigation className="h-4 w-4 mr-2" />
                          Open in Google Maps
                        </Button>
                      </div>
                    )}

                    {assignment.emergencies?.profiles?.phone && (
                      <div className="flex items-center gap-2 p-3 bg-accent/10 rounded-lg">
                        <Phone className="h-4 w-4 text-accent" />
                        <a
                          href={`tel:${assignment.emergencies.profiles.phone}`}
                          className="text-sm font-medium text-accent hover:underline"
                        >
                          {assignment.emergencies.profiles.phone}
                        </a>
                      </div>
                    )}

                    <div className="flex gap-2 pt-2">
                      {!assignment.accepted_at && (
                        <Button
                          size="sm"
                          onClick={() =>
                            updateAssignmentStatus(assignment.id, "accepted", assignment.emergency_id)
                          }
                        >
                          Accept & On My Way
                        </Button>
                      )}
                      {assignment.accepted_at && !assignment.completed_at && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            updateAssignmentStatus(assignment.id, "completed", assignment.emergency_id)
                          }
                        >
                          Mark as Completed
                        </Button>
                      )}
                    </div>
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

export default DriverDashboard;
