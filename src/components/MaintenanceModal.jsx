import { useState, useEffect } from 'react';
import * as Lucide from 'lucide-react';
import { supabase } from '../lib/supabase';
import Button from './Button';

const MaintenanceModal = ({ isOpen, onClose, onSuccess, vehicle, part }) => {
  const [formData, setFormData] = useState({
    completed_at_mileage: '',
    completed_date: new Date().toISOString().split('T')[0],
    notes: '',
    cost: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isOpen && vehicle) {
      setIsAnimating(true);
      setFormData({
        completed_at_mileage: vehicle.current_mileage || '',
        completed_date: new Date().toISOString().split('T')[0],
        notes: '',
        cost: '',
      });
      setError('');
      setIsSubmitting(false);
    } else {
      setIsAnimating(false);
      setError('');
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
    if (!formData.completed_at_mileage || !formData.completed_date) {
      setError('Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const { error: insertError } = await supabase
        .from('maintenance_history')
        .insert([
          {
            vehicle_id: vehicle.id,
            part_id: part.id,
            completed_at_mileage: parseInt(formData.completed_at_mileage),
            completed_date: formData.completed_date,
            notes: formData.notes || null,
            cost: formData.cost ? parseFloat(formData.cost) : null,
          },
        ]);

      if (insertError) throw insertError;

      onSuccess();
    } catch (error) {
      console.error('Error recording maintenance:', error);
      setError('Failed to record maintenance. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen && !isAnimating) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 transition-opacity duration-200 ${
        isAnimating ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={handleClose}
    >
      <div
        className={`bg-white rounded-lg shadow-xl w-full max-w-md transition-all duration-200 ${
          isAnimating ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800">Record Maintenance</h2>
          <button
            onClick={handleClose}
            className="text-gray-500 hover:text-gray-800 transition-colors"
          >
            <Lucide.X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="text-sm text-red-600 bg-red-100 p-2 rounded">{error}</p>
          )}

          {/* Part Info */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <p className="text-xs text-gray-600">Part</p>
            <p className="text-sm font-semibold text-gray-900">{part?.part_name}</p>
            <p className="text-xs text-gray-600 mt-1">Vehicle</p>
            <p className="text-sm font-semibold text-gray-900">
              {vehicle?.brand} {vehicle?.model}
            </p>
          </div>

          <div>
            <label
              htmlFor="completed_at_mileage"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Mileage at Service (km) *
            </label>
            <input
              type="number"
              id="completed_at_mileage"
              name="completed_at_mileage"
              value={formData.completed_at_mileage}
              onChange={handleChange}
              required
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-2 bg-white text-gray-900"
            />
          </div>

          <div>
            <label
              htmlFor="completed_date"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Service Date *
            </label>
            <input
              type="date"
              id="completed_date"
              name="completed_date"
              value={formData.completed_date}
              onChange={handleChange}
              required
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-2 bg-white text-gray-900"
            />
          </div>

          <div>
            <label
              htmlFor="cost"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Cost (Optional)
            </label>
            <input
              type="number"
              step="0.01"
              id="cost"
              name="cost"
              value={formData.cost}
              onChange={handleChange}
              placeholder="0.00"
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-2 bg-white text-gray-900 placeholder-gray-400"
            />
          </div>

          <div>
            <label
              htmlFor="notes"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Notes (Optional)
            </label>
            <textarea
              id="notes"
              name="notes"
              rows="3"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Any additional notes..."
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500 text-sm p-2 bg-white text-gray-900 placeholder-gray-400"
            ></textarea>
          </div>

          <div className="pt-2 flex justify-end gap-3">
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
              {isSubmitting ? 'Recording...' : 'Record Service'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MaintenanceModal;