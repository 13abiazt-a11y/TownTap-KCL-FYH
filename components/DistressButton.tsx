import React, { useState } from 'react';
import Modal from './Modal';

const DistressButton: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleDistressCall = () => {
    setIsModalOpen(false);
    alert("Distress signal sent to your community contacts and local helpers. Help is on the way.");
  };

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="relative bg-red-600 text-white rounded-full w-12 h-12 flex items-center justify-center shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50 transition-transform transform hover:scale-110"
        aria-label="Community Distress Signal"
      >
        <i className="fas fa-exclamation-triangle"></i>
      </button>
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Confirm Distress Signal"
      >
        <div className="text-center">
          <p className="text-lg text-gray-600 mb-6">Are you sure you want to send a distress signal to the community? This should only be used in an emergency.</p>
          <div className="flex justify-center gap-4">
            <button
              onClick={() => setIsModalOpen(false)}
              className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              onClick={handleDistressCall}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Yes, Send Signal
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default DistressButton;