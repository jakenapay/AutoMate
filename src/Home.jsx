import { useState, useEffect } from "react";
import * as Lucide from "lucide-react";
import Button from "./components/Button";
import { supabase } from "./lib/supabase";
import AddVehicleModal from "./components/AddVehicleModal";
import EditVehicleModal from "./components/EditVehicleModal";

const Home = () => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) return; // Safeguard if user logs out

      setUser(user);

      // Get user profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Get user's vehicles
      const { data: vehiclesData, error: vehiclesError } = await supabase
        .from("vehicles")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (vehiclesError) throw vehiclesError;
      setVehicles(vehiclesData || []);
    } catch (error) {
      console.error("Error fetching user data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVehicleAdded = () => {
    setIsModalOpen(false); // Close the modal
    fetchUserData(); // Refresh the list of vehicles
  };

  const handleEditVehicle = (vehicle) => {
    setSelectedVehicle(vehicle);
    setIsEditModalOpen(true);
  };

  const handleVehicleUpdated = () => {
    setIsEditModalOpen(false);
    setSelectedVehicle(null);
    fetchUserData();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white">
        <div className="text-center">
          <Lucide.Loader2 className="w-6 h-6 animate-spin text-green-600 mx-auto mb-2" />
          <p className="text-xs text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    // --- ADDITION: Fragment and Modal Component ---
    <>
      <AddVehicleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleVehicleAdded}
        user={user}
      />

      <EditVehicleModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedVehicle(null);
        }}
        onSuccess={handleVehicleUpdated}
        vehicle={selectedVehicle}
      />

      <div className="min-h-screen w-full bg-gray-50 p-3 md:px-8 lg:px-16 xl:px-32">
        <div className="max-w-4xl mx-auto bg-gray-50 rounded-lg p-6 md:p-8 my-4 md:my-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-4 bg-white border border-gray-300 rounded-lg shadow-sm p-3">
            <div className="flex items-center gap-2">
              <Lucide.Car className="w-5 h-5 text-green-600" />
              <h1 className="text-lg font-bold text-gray-900">AutoMate</h1>
            </div>
          </div>

          {/* Welcome Section */}
          <div className="mb-4 bg-white border border-gray-300 rounded-lg shadow-sm p-3">
            <h2 className="text-sm font-bold text-gray-900">
              Welcome, {profile?.full_name || profile?.username || "User"}! 👋
            </h2>
            <p className="text-xs text-gray-600 mt-1">
              Manage your vehicles and maintenance
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
            {/* User Info Box with Logout */}
            <div className="bg-white border border-gray-300 rounded-lg shadow-sm p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Lucide.User className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-gray-600">Profile</p>
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {profile?.username}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user?.email}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1 text-gray-600 hover:text-red-600 hover:bg-gray-100 rounded-lg transition-colors ml-2 flex-shrink-0"
                  title="Logout"
                >
                  <Lucide.LogOut size={14} />
                </button>
              </div>
            </div>

            {/* Total Vehicles Box with Add Vehicle */}
            <div className="bg-white border border-gray-300 rounded-lg shadow-sm p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Lucide.Car className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-gray-600">Total Vehicles</p>
                    <p className="text-xl font-bold text-gray-900">
                      {vehicles.length}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="p-1 text-gray-600 hover:text-green-600 hover:bg-gray-100 rounded-lg transition-colors ml-2 flex-shrink-0"
                  title="Add New Vehicle"
                >
                  <Lucide.Plus size={14} />
                </button>
              </div>
            </div>

            {/* Upcoming Maintenance Box */}
            <div className="bg-white border border-gray-300 rounded-lg shadow-sm p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Lucide.Wrench className="w-4 h-4 text-orange-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-gray-600">
                      Upcoming Maintenance
                    </p>
                    <p className="text-xl font-bold text-gray-900">3</p>
                    <p className="text-xs text-gray-500">Tasks pending</p>
                  </div>
                </div>
                <button
                  className="p-1 text-gray-600 hover:text-orange-600 hover:bg-gray-100 rounded-lg transition-colors ml-2 flex-shrink-0"
                  title="View All"
                >
                  <Lucide.Calendar size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Vehicles List */}
          <div className="bg-white border border-gray-300 rounded-lg shadow-sm p-3">
            <h3 className="text-sm font-bold text-gray-900 mb-3">
              Your Vehicles
            </h3>

            {vehicles.length === 0 ? (
              <div className="text-center py-6">
                <Lucide.Car className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                <p className="text-xs text-gray-600 mb-2">No vehicles yet</p>
                <Button
                  onClick={() => setIsModalOpen(true)}
                  size="xs"
                  variant="primary"
                  className="bg-green-600 hover:bg-green-700"
                  leftIcon={<Lucide.Plus size={14} />}
                >
                  Add First Vehicle
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {vehicles.map((vehicle) => (
                  <div
                    key={vehicle.id}
                    className="border border-gray-200 rounded-lg p-3 hover:-translate-y-1 transition-transform"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      {vehicle.vehicle_type === "Car" ? (
                        <Lucide.Car className="w-4 h-4 text-green-600 flex-shrink-0" />
                      ) : (
                        <Lucide.Motorcycle className="w-4 h-4 text-green-600 flex-shrink-0" />
                      )}
                      <h4 className="text-sm font-semibold text-gray-900 truncate capitalize">
                        {vehicle.brand} {vehicle.model}
                      </h4>
                    </div>
                    <div className="flex flex-row justify-between">
                      <div className="space-y-1">
                        <p className="text-xs text-gray-600">
                          Year: {vehicle.year}
                        </p>
                        <p className="text-xs text-gray-600">
                          Type: {vehicle.vehicle_type}
                        </p>
                        <p className="text-xs text-gray-600">
                          Mileage: {vehicle.current_mileage.toLocaleString()} km
                        </p>
                      </div>
                      <div>
                        <Button
                          onClick={() => handleEditVehicle(vehicle)}
                          size="xs"
                          variant="primary"
                          className="cursor-pointer bg-green-600 hover:bg-green-700"
                        >
                          <Lucide.Edit size={14} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Vehicles List */}
          <div className="bg-white border border-gray-300 rounded-lg shadow-sm p-3 mt-4">
            <h3 className="text-sm font-bold text-gray-900 mb-3">
              Vehicle Maintainable Parts
            </h3>
          </div>
        </div>
      </div>
    </> // --- ADDITION ---
  );
};

export default Home;
