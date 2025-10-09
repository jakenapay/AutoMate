import { useState, useEffect } from "react";
import * as Lucide from "lucide-react";
import { supabase } from "../lib/supabase";
import { vehicleBrands } from "../data/brands";
import Button from "./Button";

const EditVehicleModal = ({ isOpen, onClose, onSuccess, vehicle }) => {
  const [formData, setFormData] = useState({
    vehicle_type: "",
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    transmission_type: "",
    current_mileage: "",
    description: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isAnimating, setIsAnimating] = useState(false);

  // Load vehicle data when modal opens
  useEffect(() => {
    if (isOpen && vehicle) {
      setFormData({
        vehicle_type: vehicle.vehicle_type || "Car",
        brand: vehicle.brand || "",
        model: vehicle.model || "",
        year: vehicle.year || new Date().getFullYear(),
        transmission_type: vehicle.transmission_type || "Automatic",
        current_mileage: vehicle.current_mileage || "",
        description: vehicle.description || "",
      });
      setIsAnimating(true);
      setError("");
    } else if (!isOpen) {
      setIsAnimating(false);
      setError("");
      setIsSubmitting(false);
    }
  }, [isOpen, vehicle]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(() => {
      onClose();
    }, 200);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !formData.brand ||
      !formData.model ||
      !formData.year ||
      !formData.current_mileage
    ) {
      setError("Please fill in all required fields.");
      return;
    }
    setIsSubmitting(true);
    setError("");

    try {
      const { error: updateError } = await supabase
        .from("vehicles")
        .update({
          vehicle_type: formData.vehicle_type,
          brand: formData.brand,
          model: formData.model.toLowerCase(),
          year: parseInt(formData.year),
          transmission_type: formData.transmission_type,
          current_mileage: parseInt(formData.current_mileage),
          description: formData.description,
        })
        .eq("id", vehicle.id);

      if (updateError) throw updateError;

      onSuccess();
    } catch (error) {
      console.error("Error updating vehicle:", error);
      setError("Failed to update vehicle. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        "Are you sure you want to delete this vehicle? This action cannot be undone."
      )
    ) {
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const { error: deleteError } = await supabase
        .from("vehicles")
        .delete()
        .eq("id", vehicle.id);

      if (deleteError) throw deleteError;

      onSuccess();
    } catch (error) {
      console.error("Error deleting vehicle:", error);
      setError("Failed to delete vehicle. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= currentYear - 100; year--) {
      years.push(year);
    }
    return years;
  };

  if (!isOpen && !isAnimating) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 transition-opacity duration-200 ${
        isAnimating ? "opacity-100" : "opacity-0"
      }`}
      onClick={handleClose}
    >
      <div
        className={`bg-white rounded-lg shadow-xl w-full max-w-md transition-all duration-200 ${
          isAnimating ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800">Edit Vehicle</h2>
          <button
            onClick={handleClose}
            className="text-gray-500 hover:text-gray-800 transition-colors"
          >
            <Lucide.X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="text-sm text-red-600 bg-red-100 p-2 rounded">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="vehicle_type"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Vehicle Type
              </label>
              <select
                id="vehicle_type"
                name="vehicle_type"
                value={formData.vehicle_type}
                onChange={handleChange}
                className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-1 cursor-pointer bg-white text-gray-900"
              >
                <option>Car</option>
                <option>Motorcycle</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="transmission_type"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Transmission
              </label>
              <select
                id="transmission_type"
                name="transmission_type"
                value={formData.transmission_type}
                onChange={handleChange}
                className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-1 cursor-pointer bg-white text-gray-900"
              >
                <option>Automatic</option>
                <option>Manual</option>
                <option disabled>Hybrid</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="brand"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Brand
            </label>
            <select
              id="brand"
              name="brand"
              value={formData.brand}
              onChange={handleChange}
              required
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-1 cursor-pointer bg-white text-gray-900"
            >
              <option value="" disabled>
                Select a brand
              </option>
              {vehicleBrands.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="model"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Model
              </label>
              <input
                type="text"
                id="model"
                name="model"
                value={formData.model}
                onChange={handleChange}
                required
                className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-1 cursor-pointer bg-white text-gray-900"
              />
            </div>
            <div>
              <label
                htmlFor="year"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Year
              </label>
              <select
                id="year"
                name="year"
                value={formData.year}
                onChange={handleChange}
                required
                className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-1 cursor-pointer bg-white text-gray-900"
              >
                {generateYearOptions().map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="current_mileage"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Current Mileage (km)
            </label>
            <input
              type="number"
              id="current_mileage"
              name="current_mileage"
              value={formData.current_mileage}
              onChange={handleChange}
              required
              placeholder="e.g., 50000"
              className="p-1 cursor-pointer w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm bg-white text-gray-900 placeholder-gray-400"
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Description (Optional)
            </label>
            <textarea
              id="description"
              name="description"
              rows="3"
              value={formData.description}
              onChange={handleChange}
              placeholder="Any notes about the vehicle..."
              className="p-1 cursor-pointer w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm bg-white text-gray-900 placeholder-gray-400"
            ></textarea>
          </div>

          <div className="pt-2 flex justify-between items-center gap-3">
            <Button
              type="button"
              size="xs"
              variant="danger"
              onClick={handleDelete}
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700"
            >
              {isSubmitting ? "Deleting..." : "Delete"}
            </Button>
            <div className="flex gap-3">
              <Button
                type="button"
                size="xs"
                variant="secondary"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="xs"
                variant="primary"
                className="bg-green-600 hover:bg-green-700"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Updating..." : "Update Vehicle"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditVehicleModal;