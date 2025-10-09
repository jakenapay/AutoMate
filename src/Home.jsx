import { useState, useEffect } from "react";
import * as Lucide from "lucide-react";
import Button from "./components/Button";
import { supabase } from "./lib/supabase";
import AddVehicleModal from "./components/AddVehicleModal";
import EditVehicleModal from "./components/EditVehicleModal";
import MaintenanceModal from "./components/MaintenanceModal";

const Home = () => {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [selectedPart, setSelectedPart] = useState(null);
    const [maintenanceParts, setMaintenanceParts] = useState([]);
    const [partsLoading, setPartsLoading] = useState(false);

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
            if (!user) return;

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
                .order("id", { ascending: false });

            if (vehiclesError) throw vehiclesError;
            setVehicles(vehiclesData || []);
        } catch (error) {
            console.error("Error fetching user data:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchMaintenanceParts = async (vehicleId, currentMileage, vehicleType, transmissionType, initialMileage) => {
        setPartsLoading(true);
        try {
            console.log('Fetching parts for:', { vehicleId, currentMileage, vehicleType, transmissionType, initialMileage });

            // Fetch all parts
            const { data: partsData, error: partsError } = await supabase
                .from("maintenance_parts")
                .select("*")
                .order("part_name");

            console.log('Parts query result:', { partsData, partsError });

            if (partsError) throw partsError;

            // Filter by vehicle type and transmission type
            const filteredParts = partsData?.filter(part => {
                const vehicleMatch = part.applicable_vehicle === 'Both' || part.applicable_vehicle === vehicleType;
                const transMatch = part.applicable_trans === 'Both' || part.applicable_trans === transmissionType;
                return vehicleMatch && transMatch;
            });

            console.log('Filtered parts:', filteredParts);

            // Fetch maintenance history for this vehicle
            const { data: maintenanceHistory, error: historyError } = await supabase
                .from("maintenance_history")
                .select("*")
                .eq("vehicle_id", vehicleId)
                .order("completed_at_mileage", { ascending: false });

            console.log('Maintenance history:', { maintenanceHistory, historyError });

            if (historyError) {
                console.error('History error:', historyError);
            }

            // Calculate remaining km and status for each part
            const partsWithStatus = (filteredParts || []).map((part) => {
                const intervalKm = part.avg_mileage_interval || 0;

                // Find the last maintenance record for this part
                const lastMaintenance = maintenanceHistory?.find(m => m.part_id === part.id);

                // Calculate remaining km based on last service
                let remainingKm;
                let baseMileage;

                if (lastMaintenance) {
                    // If part was serviced, use that mileage as base
                    baseMileage = lastMaintenance.completed_at_mileage;
                } else {
                    // If never serviced, use the initial vehicle mileage when it was added
                    // This assumes we don't know service history before ownership
                    baseMileage = initialMileage;
                }

                const kmSinceLastService = currentMileage - baseMileage;
                remainingKm = intervalKm - kmSinceLastService;

                // Handle negative remaining km (overdue)
                if (remainingKm < 0) {
                    remainingKm = 0;
                }

                let status = "Good";
                let statusColor = "green";

                if (remainingKm === 0 || remainingKm <= intervalKm * 0.1) {
                    // Overdue or 10% or less remaining
                    status = "Bad";
                    statusColor = "red";
                } else if (remainingKm <= intervalKm * 0.25) {
                    // 25% or less remaining
                    status = "Okay";
                    statusColor = "yellow";
                }

                return {
                    ...part,
                    remainingKm,
                    status,
                    statusColor,
                    lastServiceMileage: lastMaintenance?.completed_at_mileage || null,
                    lastServiceDate: lastMaintenance?.completed_date || null,
                };
            });

            // Sort by remaining km (most urgent first)
            partsWithStatus.sort((a, b) => a.remainingKm - b.remainingKm);

            console.log('Final parts with status:', partsWithStatus);
            setMaintenanceParts(partsWithStatus);
        } catch (error) {
            console.error("Error fetching maintenance parts:", error);
            setMaintenanceParts([]);
        } finally {
            setPartsLoading(false);
        }
    };

    const handleSelectVehicle = (vehicle) => {
        setSelectedVehicle(vehicle);
        fetchMaintenanceParts(
            vehicle.id,
            vehicle.current_mileage,
            vehicle.vehicle_type,
            vehicle.transmission_type,
            vehicle.initial_mileage || vehicle.current_mileage // Use initial_mileage from DB
        );
    };

    const handleVehicleAdded = () => {
        setIsModalOpen(false);
        fetchUserData();
    };

    const handleEditVehicle = (vehicle) => {
        setSelectedVehicle(vehicle);
        setIsEditModalOpen(true);
    };

    const handleVehicleUpdated = async () => {
        setIsEditModalOpen(false);

        if (selectedVehicle) {
            // Fetch the updated vehicle directly from database
            const { data: updatedVehicle, error } = await supabase
                .from("vehicles")
                .select("*")
                .eq("id", selectedVehicle.id)
                .single();

            if (error) {
                console.error("Error fetching updated vehicle:", error);
            } else if (updatedVehicle) {
                // Update selected vehicle with fresh data
                setSelectedVehicle(updatedVehicle);

                // Recalculate parts with new mileage
                await fetchMaintenanceParts(
                    updatedVehicle.id,
                    updatedVehicle.current_mileage,
                    updatedVehicle.vehicle_type,
                    updatedVehicle.transmission_type,
                    updatedVehicle.initial_mileage || updatedVehicle.current_mileage // Use initial_mileage from DB
                );
            }
        }

        // Refresh the vehicles list
        await fetchUserData();
    };

    const handleOpenMaintenanceModal = (part) => {
        setSelectedPart(part);
        setIsMaintenanceModalOpen(true);
    };

    const handleMaintenanceRecorded = () => {
        setIsMaintenanceModalOpen(false);
        setSelectedPart(null);
        // Refresh parts list
        if (selectedVehicle) {
            fetchMaintenanceParts(
                selectedVehicle.id,
                selectedVehicle.current_mileage,
                selectedVehicle.vehicle_type,
                selectedVehicle.transmission_type,
                selectedVehicle.initial_mileage || selectedVehicle.current_mileage // Use initial_mileage from DB
            );
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/";
    };

    const getStatusBadge = (status, statusColor) => {
        const colors = {
            green: "bg-green-100 text-green-800 border-green-200",
            yellow: "bg-yellow-100 text-yellow-800 border-yellow-200",
            red: "bg-red-100 text-red-800 border-red-200",
        };

        return (
            <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colors[statusColor]
                    }`}
            >
                {status}
            </span>
        );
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
                }}
                onSuccess={handleVehicleUpdated}
                vehicle={selectedVehicle}
            />

            <MaintenanceModal
                isOpen={isMaintenanceModalOpen}
                onClose={() => {
                    setIsMaintenanceModalOpen(false);
                    setSelectedPart(null);
                }}
                onSuccess={handleMaintenanceRecorded}
                vehicle={selectedVehicle}
                part={selectedPart}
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

                        {/* /* Upcoming Maintenance Box */}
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
                                        <p className="text-xl font-bold text-gray-900">
                                            {maintenanceParts.filter(p => p.status === "Bad" || p.status === "Okay").length}
                                        </p>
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
                            <div className="overflow-y-auto max-h-80">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {vehicles.map((vehicle) => (
                                        <div
                                            key={vehicle.id}
                                            onClick={() => handleSelectVehicle(vehicle)}
                                            className={`border rounded-lg p-3 hover:-translate-y-1 transition-all cursor-pointer ${selectedVehicle?.id === vehicle.id
                                                ? "border-green-500 bg-green-50"
                                                : "border-gray-200"
                                                }`}
                                        >
                                            <div className="flex items-center gap-2 mb-2">
                                                {vehicle.vehicle_type === "Car" ? (
                                                    <Lucide.Car className="w-4 h-4 text-green-600 flex-shrink-0" />
                                                ) : (
                                                    <Lucide.Bike className="w-4 h-4 text-green-600 flex-shrink-0" />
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
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleEditVehicle(vehicle);
                                                        }}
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
                            </div>
                        )}
                    </div>

                    {/* Vehicle Maintainable Parts List */}
                    <div className="bg-white border border-gray-300 rounded-lg shadow-sm p-3 mt-4">
                        <h3 className="text-sm font-bold text-gray-900 mb-3">
                            Vehicle Maintainable Parts
                            {selectedVehicle && (
                                <span className="ml-2 text-xs font-normal text-gray-600">
                                    for {selectedVehicle.brand} {selectedVehicle.model}
                                </span>
                            )}
                        </h3>

                        {!selectedVehicle ? (
                            <div className="text-center py-8">
                                <Lucide.HelpCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                                <p className="text-sm font-medium text-gray-700 mb-1">
                                    No vehicle selected
                                </p>
                                <p className="text-xs text-gray-500">
                                    Please select a vehicle above to view its maintainable parts
                                </p>
                            </div>
                        ) : partsLoading ? (
                            <div className="text-center py-8">
                                <Lucide.Loader2 className="w-8 h-8 animate-spin text-green-600 mx-auto mb-2" />
                                <p className="text-xs text-gray-600">Loading parts...</p>
                            </div>
                        ) : maintenanceParts.length === 0 ? (
                            <div className="text-center py-8">
                                <Lucide.Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                                <p className="text-sm font-medium text-gray-700 mb-1">
                                    No maintenance parts found
                                </p>
                                <p className="text-xs text-gray-500">
                                    No parts are configured for this vehicle
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-hidden border border-gray-200 rounded-lg">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-xs">
                                        <thead className="bg-gray-50 sticky top-0">
                                            <tr className="border-b border-gray-200">
                                                <th className="text-left py-3 px-3 font-semibold text-gray-700">
                                                    Part Name
                                                </th>
                                                <th className="text-left py-3 px-3 font-semibold text-gray-700">
                                                    Interval (km)
                                                </th>
                                                <th className="text-left py-3 px-3 font-semibold text-gray-700">
                                                    Last Service
                                                </th>
                                                <th className="text-left py-3 px-3 font-semibold text-gray-700">
                                                    Remaining (km)
                                                </th>
                                                <th className="text-left py-3 px-3 font-semibold text-gray-700">
                                                    Status
                                                </th>
                                                <th className="text-left py-3 px-3 font-semibold text-gray-700">
                                                    Action
                                                </th>
                                            </tr>
                                        </thead>
                                    </table>
                                </div>
                                <div className="overflow-y-auto max-h-80">
                                    <table className="w-full text-xs">
                                        <tbody>
                                            {maintenanceParts.map((part) => (
                                                <tr
                                                    key={part.id}
                                                    className="border-b border-gray-100 hover:bg-gray-50"
                                                >
                                                    <td className="py-3 px-3 font-medium text-gray-900">
                                                        {part.part_name}
                                                    </td>
                                                    <td className="py-3 px-3 text-gray-600">
                                                        {part.avg_mileage_interval?.toLocaleString() || "N/A"}
                                                    </td>
                                                    <td className="py-3 px-3 text-gray-600">
                                                        {part.lastServiceMileage
                                                            ? `${part.lastServiceMileage.toLocaleString()} km`
                                                            : "Never"}
                                                    </td>
                                                    <td className="py-3 px-3 text-gray-600">
                                                        {part.remainingKm.toLocaleString()}
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        {getStatusBadge(part.status, part.statusColor)}
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        <Button
                                                            onClick={() => handleOpenMaintenanceModal(part)}
                                                            size="xs"
                                                            variant="primary"
                                                            className="bg-green-600 hover:bg-green-700 cursor-pointer"
                                                        >
                                                            <Lucide.Plus size={12} />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default Home;