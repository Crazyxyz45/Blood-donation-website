import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import bcrypt from 'bcryptjs'

const DonorDashboard = ({ donor, onLogout }) => {
  const [hospitals, setHospitals] = useState([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedHospitalForScheduling, setSelectedHospitalForScheduling] = useState(null);
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [donationHistory, setDonationHistory] = useState([]); // New state for donation history

  useEffect(() => {
    fetchHospitals();
    fetchUpcomingAppointments();
    fetchDonationHistory(); // Fetch donation history on component mount
  }, []);

  const fetchHospitals = async () => {
    try {
      const { data, error } = await supabase
        .from('hospitals')
        .select('*');
      if (error) throw error;
      setHospitals(data);
    } catch (error) {
      console.error('Error fetching hospitals:', error);
    }
  };

  const fetchUpcomingAppointments = async () => {
    try {
      console.log('Fetching upcoming appointments for donor:', donor.id);
      const { data, error } = await supabase
        .from('appointments')
        .select('*, hospitals(name)')
        .eq('donor_id', donor.id)
        .eq('status', 'Scheduled') // Filter for scheduled appointments
        .gte('appointment_date', new Date().toISOString().split('T')[0]) // Filter for future appointments
        .order('appointment_date', { ascending: true });

      if (error) {
        console.error('Supabase error fetching appointments:', error);
        throw error;
      }

      console.log('Upcoming appointments data:', data);
      setUpcomingAppointments(data || []);
    } catch (error) {
      console.error('Error fetching upcoming appointments:', error);
    }
  };

  const fetchDonationHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*, hospitals(name)')
        .eq('donor_id', donor.id)
        .not('status', 'eq', 'Scheduled') // Exclude scheduled appointments
        .order('appointment_date', { ascending: false });

      if (error) throw error;
      setDonationHistory(data || []);
    } catch (error) {
      console.error('Error fetching donation history:', error);
    }
  };

  const handleScheduleClick = (hospital) => {
    setSelectedHospitalForScheduling(hospital);
    setShowScheduleModal(true);
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      console.log('Scheduling appointment with data:', {
        donor_id: donor.id,
        hospital_id: selectedHospitalForScheduling.id,
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        blood_type: donor.blood_type,
        status: 'Scheduled',
      });

      const { data, error } = await supabase
        .from('appointments')
        .insert([
          {
            donor_id: donor.id,
            hospital_id: selectedHospitalForScheduling.id,
            appointment_date: appointmentDate,
            appointment_time: appointmentTime,
            blood_type: donor.blood_type,
            status: 'Scheduled',
          },
        ])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      console.log('Appointment created successfully:', data);
      setShowScheduleModal(false);
      setAppointmentDate('');
      setAppointmentTime('');
      setSelectedHospitalForScheduling(null);
      fetchUpcomingAppointments(); // Refresh upcoming appointments
      alert('Appointment scheduled successfully! You can view it in your upcoming appointments.');
    } catch (error) {
      console.error('Error scheduling appointment:', error);
      alert('Error scheduling appointment: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 p-6 sm:p-10 lg:p-12">
      <div className="flex justify-between items-center mb-10">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Welcome, <span className="text-red-600">{donor.name}</span></h2>
        <button
          onClick={onLogout}
          className="bg-red-600 text-white px-6 py-2 rounded-full shadow-lg hover:bg-red-700 transition-all duration-300 transform hover:scale-105 text-lg font-semibold"
        >
          Logout
        </button>
      </div>
      <div className="space-y-12">
        {/* Upcoming Appointments Section */}
        <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Your Upcoming Appointments</h3>
          {upcomingAppointments.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingAppointments.map((appointment) => (
                <div key={appointment.id} className="border border-gray-200 rounded-lg p-6 shadow-md bg-blue-50 transition-transform duration-200 hover:scale-105">
                  <h4 className="font-bold text-xl text-blue-800 mb-2">{appointment.hospitals.name}</h4>
                  <p className="text-gray-700"><span className="font-semibold">Date:</span> {appointment.appointment_date}</p>
                  <p className="text-gray-700"><span className="font-semibold">Time:</span> {appointment.appointment_time}</p>
                  <p className="text-gray-700"><span className="font-semibold">Status:</span> <span className="text-blue-600 font-medium">{appointment.status}</span></p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-lg">You have no upcoming appointments. Schedule one below!</p>
          )}
        </div>

        {/* Available Hospitals Section */}
        <div className="mt-12">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Available Hospitals for Blood Donation</h3>
          <p className="text-gray-600 text-lg mb-8">Find a convenient location to make your life-saving donation.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hospitals.map((hospital) => (
              <div key={hospital.id} className="bg-white shadow-xl rounded-lg p-8 transform transition-transform duration-300 hover:scale-105 border border-gray-200">
                <h4 className="font-bold text-2xl text-gray-900 mb-2">{hospital.name}</h4>
                <p className="text-gray-600 mb-1"><i className="fas fa-map-marker-alt mr-2"></i>{hospital.address}</p>
                <p className="text-gray-600 mb-4"><i className="fas fa-phone mr-2"></i>Contact: {hospital.contact}</p>
                <button
                  onClick={() => handleScheduleClick(hospital)}
                  className="w-full bg-red-600 text-white px-6 py-3 rounded-full text-lg font-semibold shadow-md hover:bg-red-700 transition-colors duration-200"
                >
                  Schedule Donation
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Donation History Section */}
        <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Your Donation History</h3>
          {donationHistory.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {donationHistory.map((historyItem) => (
                <div key={historyItem.id} className="border border-gray-200 rounded-lg p-6 shadow-md bg-green-50 transition-transform duration-200 hover:scale-105">
                  <h4 className="font-bold text-xl text-green-800 mb-2">{historyItem.hospitals.name}</h4>
                  <p className="text-gray-700"><span className="font-semibold">Date:</span> {historyItem.appointment_date}</p>
                  <p className="text-gray-700"><span className="font-semibold">Blood Type:</span> {historyItem.blood_type}</p>
                  <p className="text-gray-700"><span className="font-semibold">Status:</span> <span className="text-green-600 font-medium">{historyItem.status}</span></p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-lg">No past donations recorded yet. Make a difference today!</p>
          )}
        </div>

      </div>

      {/* Schedule Donation Modal */}
      {showScheduleModal && selectedHospitalForScheduling && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white p-10 rounded-xl shadow-2xl max-w-md w-full text-center transform scale-95 animate-scale-in border border-gray-200">
            <h3 className="text-3xl font-extrabold text-gray-900 mb-6">Schedule Donation at <span className="text-red-600">{selectedHospitalForScheduling.name}</span></h3>
            <form onSubmit={handleScheduleSubmit} className="space-y-6">
              <div>
                <label htmlFor="appointmentDate" className="block text-lg font-medium text-gray-700 text-left mb-2">Date</label>
                <input
                  type="date"
                  id="appointmentDate"
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  required
                  className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                />
              </div>
              <div>
                <label htmlFor="appointmentTime" className="block text-lg font-medium text-gray-700 text-left mb-2">Time</label>
                <input
                  type="time"
                  id="appointmentTime"
                  value={appointmentTime}
                  onChange={(e) => setAppointmentTime(e.target.value)}
                  required
                  className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                />
              </div>
              <div className="flex justify-end space-x-4 mt-8">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-6 py-3 bg-gray-300 text-gray-800 rounded-full font-semibold hover:bg-gray-400 transition-colors duration-200 shadow-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-red-600 text-white rounded-full font-semibold hover:bg-red-700 transition-colors duration-200 shadow-md"
                >
                  Confirm Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const HospitalDashboard = ({ hospital, onLogout }) => {
  const [donors, setDonors] = useState([]);
  const [bloodRequests, setBloodRequests] = useState([]);
  const [bloodInventory, setBloodInventory] = useState([]); // New state for blood inventory
  const [donorAppointments, setDonorAppointments] = useState([]); // New state for donor appointments
  const [newRequestData, setNewRequestData] = useState({
    name: '',
    blood_type: '',
    units: '',
    contact: '',
    urgency: 'Normal',
    reason: '',
  });
  const [inventoryFormData, setInventoryFormData] = useState({
    blood_type: '',
    units_available: '',
  });
  const [editingInventory, setEditingInventory] = useState(null);

  useEffect(() => {
    fetchDonors();
    fetchBloodRequests();
    fetchBloodInventory(); // Fetch blood inventory on component mount
    fetchDonorAppointments(); // Fetch donor appointments on component mount
  }, []);

  const fetchDonors = async () => {
    try {
      const { data, error } = await supabase
        .from('donors')
        .select('*');
      if (error) throw error;
      setDonors(data);
    } catch (error) {
      console.error('Error fetching donors:', error);
    }
  };

  const fetchBloodRequests = async () => {
    try {
      const { data, error } = await supabase
        .from('blood_requests')
        .select('*')
        .eq('hospital_id', hospital.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setBloodRequests(data);
    } catch (error) {
      console.error('Error fetching blood requests:', error);
    }
  };

  const fetchBloodInventory = async () => { // New function to fetch blood inventory
    try {
      const { data, error } = await supabase
        .from('hospital_blood_inventory')
        .select('*')
        .eq('hospital_id', hospital.id);
      if (error) throw error;
      setBloodInventory(data);
    } catch (error) {
      console.error('Error fetching blood inventory:', error);
    }
  };

  const fetchDonorAppointments = async () => { // New function to fetch donor appointments
    try {
      console.log('Fetching donor appointments for hospital:', hospital.id);
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          donors (
            name,
            blood_type,
            contact,
            email
          )
        `)
        .eq('hospital_id', hospital.id)
        .order('appointment_date', { ascending: true });
      
      if (error) {
        console.error('Supabase error fetching donor appointments:', error);
        throw error;
      }
      
      console.log('Donor appointments data:', data);
      setDonorAppointments(data || []);
    } catch (error) {
      console.error('Error fetching donor appointments:', error);
    }
  };

  const handleNewRequestChange = (e) => {
    setNewRequestData({
      ...newRequestData,
      [e.target.name]: e.target.value,
    });
  };

  const handleNewRequestSubmit = async (e) => {
    e.preventDefault();
    try {
      console.log('Creating blood request with data:', { ...newRequestData, hospital_id: hospital.id });
      
      const { data, error } = await supabase
        .from('blood_requests')
        .insert([{ ...newRequestData, hospital_id: hospital.id, status: 'Active' }])
        .select();
      
      if (error) {
        console.error('Supabase error creating blood request:', error);
        throw error;
      }
      
      console.log('Blood request created successfully:', data);
      setNewRequestData({
        name: '',
        blood_type: '',
        units: '',
        contact: '',
        urgency: 'Normal',
        reason: '',
      });
      fetchBloodRequests(); // Refresh requests
      alert('Blood request added successfully! It will appear on the main site.');
    } catch (error) {
      console.error('Error adding blood request:', error);
      alert('Error adding blood request: ' + error.message);
    }
  };

  const handleInventoryChange = (e) => {
    setInventoryFormData({
      ...inventoryFormData,
      [e.target.name]: e.target.value,
    });
  };

  const handleInventorySubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingInventory) {
        // Update existing inventory
        const { error } = await supabase
          .from('hospital_blood_inventory')
          .update(inventoryFormData)
          .eq('id', editingInventory.id);
        if (error) throw error;
        setEditingInventory(null);
        alert('Inventory updated successfully!');
      } else {
        // Add new inventory
        const { error } = await supabase
          .from('hospital_blood_inventory')
          .insert([{ ...inventoryFormData, hospital_id: hospital.id }]);
        if (error) throw error;
        alert('New blood type added to inventory!');
      }
      setInventoryFormData({
        blood_type: '',
        units_available: '',
      });
      fetchBloodInventory(); // Refresh inventory
    } catch (error) {
      console.error('Error saving blood inventory:', error);
      alert('Error saving blood inventory: ' + error.message);
    }
  };

  const handleEditInventory = (item) => {
    setEditingInventory(item);
    setInventoryFormData({
      blood_type: item.blood_type,
      units_available: item.units_available,
    });
  };

  const handleCancelEdit = () => {
    setEditingInventory(null);
    setInventoryFormData({
      blood_type: '',
      units_available: '',
    });
  };

  const markDonationComplete = async (requestId) => {
    try {
      const { error } = await supabase
        .from('blood_requests')
        .update({ status: 'Completed' })
        .eq('id', requestId);
      
      if (error) throw error;
      
      // Refresh the blood requests list
      fetchBloodRequests();
      
      // Show success message
      alert('Blood request marked as completed!');
    } catch (error) {
      console.error('Error marking request as complete:', error);
      alert('Error marking request as complete: ' + error.message);
    }
  };

  const markAppointmentComplete = async (appointmentId) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ status: 'Completed' })
        .eq('id', appointmentId);
      
      if (error) throw error;
      
      // Refresh the donor appointments list
      fetchDonorAppointments();
      
      // Show success message
      alert('Donation appointment marked as completed!');
    } catch (error) {
      console.error('Error marking appointment as complete:', error);
      alert('Error marking appointment as complete: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 p-6 sm:p-10 lg:p-12">
      <div className="flex justify-between items-center mb-10">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Welcome, <span className="text-red-600">{hospital.hospital_name || hospital.name}</span></h2>
        <button
          onClick={onLogout}
          className="bg-red-600 text-white px-6 py-2 rounded-full shadow-lg hover:bg-red-700 transition-all duration-300 transform hover:scale-105 text-lg font-semibold"
        >
          Logout
        </button>
      </div>
      <div className="space-y-12">
        {/* New Blood Request Form */}
        <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Create New Blood Request</h3>
          <form onSubmit={handleNewRequestSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="requestName" className="block text-base font-medium text-gray-700">Patient Name</label>
                <input
                  type="text"
                  name="name"
                  id="requestName"
                  value={newRequestData.name}
                  onChange={handleNewRequestChange}
                  required
                  className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                />
              </div>
              <div>
                <label htmlFor="requestBloodType" className="block text-base font-medium text-gray-700">Blood Type</label>
                <select
                  name="blood_type"
                  id="requestBloodType"
                                      value={newRequestData.blood_type}
                  onChange={handleNewRequestChange}
                  required
                  className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                >
                  <option value="">Select blood type</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
              <div>
                <label htmlFor="requestUnits" className="block text-base font-medium text-gray-700">Units Required</label>
                <input
                  type="number"
                  name="units"
                  id="requestUnits"
                  value={newRequestData.units}
                  onChange={handleNewRequestChange}
                  required
                  min="1"
                  className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                />
              </div>
              <div>
                <label htmlFor="requestContact" className="block text-base font-medium text-gray-700">Contact Number</label>
                <input
                  type="tel"
                  name="contact"
                  id="requestContact"
                  value={newRequestData.contact}
                  onChange={handleNewRequestChange}
                  required
                  className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                />
              </div>
              <div>
                <label htmlFor="requestUrgency" className="block text-base font-medium text-gray-700">Urgency Level</label>
                <select
                  name="urgency"
                  id="requestUrgency"
                  value={newRequestData.urgency}
                  onChange={handleNewRequestChange}
                  required
                  className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                >
                  <option value="Normal">Normal</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Immediate">Immediate</option>
                </select>
              </div>
              <div>
                <label htmlFor="requestReason" className="block text-base font-medium text-gray-700">Reason for Request</label>
                <textarea
                  name="reason"
                  id="requestReason"
                  value={newRequestData.reason}
                  onChange={handleNewRequestChange}
                  required
                  rows="3"
                  className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                  placeholder="e.g., Major surgery, Accident case, etc."
                />
              </div>
            </div>
            <div className="mt-6">
              <button
                type="submit"
                className="w-full flex justify-center py-3 px-6 border border-transparent rounded-full shadow-lg text-lg font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
              >
                Submit Blood Request
              </button>
            </div>
          </form>
        </div>

        {/* Blood Availability Section */}
        <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Blood Availability</h3>
          {bloodInventory.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              {bloodInventory.map((item) => (
                <div key={item.id} className="border border-gray-200 rounded-lg p-6 shadow-md bg-purple-50 transition-transform duration-200 hover:scale-105">
                  <h4 className="font-bold text-xl text-purple-800 mb-2">Blood Type: {item.blood_type}</h4>
                  <p className="text-gray-700"><span className="font-semibold">Units Available:</span> {item.units_available}</p>
                  <button
                    onClick={() => handleEditInventory(item)}
                    className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-full text-lg font-semibold shadow-md hover:bg-blue-700 transition-colors duration-200"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-lg mb-6">No blood inventory data available. Add some below!</p>
          )}
          {/* Form for adding/updating blood availability */}
          <div>
            <h4 className="text-xl font-semibold text-gray-800 mb-4">{editingInventory ? 'Edit Blood Inventory' : 'Add New Blood Type'}</h4>
            <form onSubmit={handleInventorySubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="bloodType" className="block text-base font-medium text-gray-700">Blood Type</label>
                  <select
                    name="blood_type"
                    id="bloodType"
                    value={inventoryFormData.blood_type}
                    onChange={handleInventoryChange}
                    required
                    className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                  >
                    <option value="">Select blood type</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="unitsAvailable" className="block text-base font-medium text-gray-700">Units Available</label>
                  <input
                    type="number"
                    name="units_available"
                    id="unitsAvailable"
                    value={inventoryFormData.units_available}
                    onChange={handleInventoryChange}
                    required
                    min="0"
                    className="mt-1 block w-full rounded-lg border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 text-base p-3"
                  />
                </div>
              </div>
              <div className="col-span-full flex space-x-4">
                <button
                  type="submit"
                  className="flex-1 justify-center py-3 px-6 border border-transparent rounded-full shadow-lg text-lg font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
                >
                  {editingInventory ? 'Update Inventory' : 'Add to Inventory'}
                </button>
                {editingInventory && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="flex-1 justify-center py-3 px-6 border border-transparent rounded-full shadow-lg text-lg font-semibold text-gray-700 bg-gray-300 hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors duration-200"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Blood Requests Section */}
        <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Incoming Blood Requests</h3>
          {bloodRequests.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {bloodRequests.map((request) => {
                const isCompleted = request.status === 'Completed';
                return (
                  <div key={request.id} className={`border border-gray-200 rounded-lg p-6 shadow-md transition-transform duration-200 hover:scale-105 ${
                    isCompleted ? 'bg-gray-50' : 'bg-yellow-50'
                  }`}>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className={`font-bold text-xl ${isCompleted ? 'text-gray-600' : 'text-yellow-800'}`}>
                        Patient: {request.name}
                      </h4>
                      <div className="flex gap-2">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          request.urgency === 'Immediate' ? 'bg-red-100 text-red-800' :
                          request.urgency === 'Urgent' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {request.urgency}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          isCompleted ? 'bg-gray-100 text-gray-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {isCompleted ? 'Completed' : 'Active'}
                        </span>
                      </div>
                    </div>
                    <p className="text-gray-700"><span className="font-semibold">Blood Type:</span> {request.blood_type}</p>
                    <p className="text-gray-700"><span className="font-semibold">Units Required:</span> {request.units}</p>
                    <p className="text-gray-700"><span className="font-semibold">Contact:</span> {request.contact}</p>
                    <p className="text-gray-700"><span className="font-semibold">Reason:</span> {request.reason}</p>
                    {!isCompleted && (
                      <button
                        onClick={() => markDonationComplete(request.id)}
                        className="mt-4 w-full bg-green-600 text-white px-6 py-3 rounded-full text-lg font-semibold shadow-md hover:bg-green-700 transition-colors duration-200"
                      >
                        Mark as Complete
                      </button>
                    )}
                    {isCompleted && (
                      <div className="mt-4 w-full bg-gray-200 text-gray-600 px-6 py-3 rounded-full text-lg font-semibold text-center">
                        ✓ Completed
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-600 text-lg">No pending blood requests at the moment.</p>
          )}
        </div>
        
        {/* Registered Donors Section */}
        <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Registered Donors</h3>
          <p className="text-gray-600 text-lg mb-8">Browse through our list of generous individuals ready to donate.</p>
          {donors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {donors.map((donorItem) => (
                <div key={donorItem.id} className="border border-gray-200 rounded-lg p-6 shadow-md bg-blue-50 transition-transform duration-200 hover:scale-105">
                  <h4 className="font-bold text-xl text-blue-800 mb-2">{donorItem.name}</h4>
                  <p className="text-gray-700"><span className="font-semibold">Blood Type:</span> {donorItem.blood_type}</p>
                  <p className="text-gray-700"><span className="font-semibold">Age:</span> {donorItem.age}</p>
                  <p className="text-gray-700"><span className="font-semibold">Contact:</span> {donorItem.contact}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-lg">No registered donors yet.</p>
          )}
        </div>

        {/* Donor Appointments Section */}
        <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Scheduled Donor Appointments</h3>
          <p className="text-gray-600 text-lg mb-8">View donors who have scheduled appointments at your hospital.</p>
          {donorAppointments.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {donorAppointments.map((appointment) => {
                const isCompleted = appointment.status === 'Completed';
                return (
                  <div key={appointment.id} className={`border border-gray-200 rounded-lg p-6 shadow-md transition-transform duration-200 hover:scale-105 ${
                    isCompleted ? 'bg-gray-50' : 'bg-green-50'
                  }`}>
                    <div className="flex justify-between items-start mb-3">
                      <h4 className={`font-bold text-xl ${isCompleted ? 'text-gray-600' : 'text-green-800'}`}>
                        {appointment.donors?.name || 'Unknown Donor'}
                      </h4>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        isCompleted ? 'bg-gray-100 text-gray-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {isCompleted ? 'Completed' : 'Scheduled'}
                      </span>
                    </div>
                    <p className="text-gray-700"><span className="font-semibold">Blood Type:</span> {appointment.donors?.blood_type || appointment.blood_type}</p>
                    <p className="text-gray-700"><span className="font-semibold">Date:</span> {appointment.appointment_date}</p>
                    <p className="text-gray-700"><span className="font-semibold">Time:</span> {appointment.appointment_time}</p>
                    <p className="text-gray-700"><span className="font-semibold">Contact:</span> {appointment.donors?.contact || 'N/A'}</p>
                    {!isCompleted && (
                      <button
                        onClick={() => markAppointmentComplete(appointment.id)}
                        className="mt-4 w-full bg-green-600 text-white px-6 py-3 rounded-full text-lg font-semibold shadow-md hover:bg-green-700 transition-colors duration-200"
                      >
                        Mark as Completed
                      </button>
                    )}
                    {isCompleted && (
                      <div className="mt-4 w-full bg-gray-200 text-gray-600 px-6 py-3 rounded-full text-lg font-semibold text-center">
                        ✓ Donation Completed
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-600 text-lg">No scheduled appointments at the moment.</p>
          )}
        </div>

      </div>
    </div>
  );
};

function App() {
  const [view, setView] = useState('home');
  const [currentUser, setCurrentUser] = useState(null);
  const [loginType, setLoginType] = useState(null);
  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  });

  const [stats] = useState({
    livesSaved: '1000+',
    partnerHospitals: '50+',
    activeDonors: '500+'
  })

  const [hospitals] = useState([
    {
      name: 'City General Hospital',
      address: '123 Medical Center Dr, Mumbai',
      status: 'Accepting Donations',
      distance: '2.3 km',
      phone: '+91 22 1234 5678',
      acceptingGroups: ['O+', 'A+', 'B+', 'AB+'],
      urgentNeed: ['O-', 'A-']
    },
    {
      name: 'Metro Emergency Care',
      address: '456 Health Plaza, Mumbai',
      status: 'Urgent Need',
      distance: '3.7 km',
      phone: '+91 22 9876 5432',
      acceptingGroups: ['O+', 'O-', 'A+', 'B-'],
      urgentNeed: ['B+', 'AB-']
    }
  ])

  const [alerts] = useState([
    {
      name: 'Rajesh Kumar',
      urgency: 'Immediate',
      status: 'Active',
      hospital: 'Apollo Hospital, Mumbai • Andheri West',
      bloodType: 'O-',
      timeAgo: '5 mins ago',
      unitsNeeded: 3,
      reason: 'Major surgery',
      contact: '+91 98765 43210'
    },
    {
      name: 'Priya Sharma',
      urgency: 'Urgent',
      status: 'Active',
      hospital: 'Fortis Hospital, Delhi • Saket',
      bloodType: 'A+',
      timeAgo: '15 mins ago',
      unitsNeeded: 2,
      reason: 'Accident case',
      contact: '+91 87654 32109'
    }
  ])

  const [donorFormData, setDonorFormData] = useState({
    donorName: '',
    donorBloodType: '',
    donorAge: '',
    donorContact: '',
    donorEmail: '',
    donorAddress: '',
    donorPassword: '',
    donorConfirmPassword: ''
  })

  const [hospitalFormData, setHospitalFormData] = useState({
    hospitalName: '',
    hospitalType: '',
    hospitalAddress: '',
    hospitalContact: '',
    hospitalEmail: '',
    hospitalLicense: '',
    hospitalPassword: '',
    hospitalConfirmPassword: ''
  })

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [realBloodRequests, setRealBloodRequests] = useState([]);
  const [realHospitals, setRealHospitals] = useState([]);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Try to fetch donor profile
        const { data: donor, error: donorError } = await supabase
          .from('donors')
          .select('*')
          .eq('id', user.id)
          .single();

        if (donorError && donorError.code !== 'PGRST116') { // PGRST116 means no rows found
          console.error('Error fetching donor profile on checkUser:', donorError);
          // Optionally sign out if there's a critical error fetching profile
          await supabase.auth.signOut();
          return;
        }
        
        if (donor) {
          setCurrentUser(donor);
          setLoginType('donor');
          setView('donor-dashboard');
        } else {
          // If not a donor, try to fetch hospital profile
          const { data: hospital, error: hospitalError } = await supabase
            .from('hospitals')
            .select('*')
            .eq('id', user.id)
            .single();

          if (hospitalError && hospitalError.code !== 'PGRST116') {
            console.error('Error fetching hospital profile on checkUser:', hospitalError);
            await supabase.auth.signOut();
            return;
          }

          if (hospital) {
            setCurrentUser(hospital);
            setLoginType('hospital');
            setView('hospital-dashboard');
          } else {
            // User logged in via Auth, but no corresponding profile found in custom tables
            console.warn('Logged in user has no matching donor or hospital profile.', user);
            await supabase.auth.signOut();
            setCurrentUser(null);
            setLoginType(null);
            setView('home'); // Redirect to home or a profile creation page
          }
        }
      } else {
        // No user logged in, revert to home view
        setCurrentUser(null);
        setLoginType(null);
        setView('home');
      }
    };
    checkUser();
    fetchBloodRequests();
    fetchHospitals();
  }, []);

  const fetchBloodRequests = async () => {
    try {
      console.log('Fetching blood requests for main site...');
      const { data, error } = await supabase
        .from('blood_requests')
        .select(`
          *,
          hospitals (
            name,
            address
          )
        `)
        .eq('status', 'Active')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Supabase error fetching blood requests:', error);
        throw error;
      }
      
      console.log('Blood requests data:', data);
      setRealBloodRequests(data || []);
    } catch (error) {
      console.error('Error fetching blood requests:', error);
    }
  };

  // Function to refresh blood requests (can be called from other components)
  const refreshBloodRequests = () => {
    fetchBloodRequests();
  };

  const fetchHospitals = async () => {
    try {
      console.log('Fetching hospitals...');
      
      // First, fetch hospitals
      const { data: hospitalsData, error: hospitalsError } = await supabase
        .from('hospitals')
        .select('*')
        .order('name', { ascending: true });
      
      if (hospitalsError) {
        console.error('Supabase hospitals error:', hospitalsError);
        throw hospitalsError;
      }
      
      console.log('Hospitals data:', hospitalsData);
      
      // Then, fetch blood inventory for each hospital
      if (hospitalsData && hospitalsData.length > 0) {
        const { data: inventoryData, error: inventoryError } = await supabase
          .from('hospital_blood_inventory')
          .select('*');
        
        if (inventoryError) {
          console.error('Supabase inventory error:', inventoryError);
        } else {
          console.log('Inventory data:', inventoryData);
          
          // Combine hospitals with their inventory
          const hospitalsWithInventory = hospitalsData.map(hospital => ({
            ...hospital,
            hospital_blood_inventory: inventoryData.filter(inv => inv.hospital_id === hospital.id)
          }));
          
          setRealHospitals(hospitalsWithInventory);
        }
      } else {
        setRealHospitals([]);
      }
    } catch (error) {
      console.error('Error fetching hospitals:', error);
      setRealHospitals([]);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage(null); // Clear previous errors
    
    try {
      // Try to sign in with Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginData.email,
        password: loginData.password,
      });

      if (error) {
        console.error('Supabase Auth SignIn Error details:', error);
        
        // Check if it's an email confirmation error and provide helpful message
        if (error.message === 'Email not confirmed') {
          setErrorMessage('Please disable email confirmation in Supabase settings for demo purposes, or use registered credentials.');
        } else if (error.message === 'Invalid login credentials') {
          setErrorMessage('Invalid email or password. Please use the credentials you registered with.');
        } else {
          setErrorMessage('Login failed: ' + error.message);
        }
        return;
      }

      if (!data.user) {
        setErrorMessage('Login failed: No user object returned from Supabase Auth.');
        return;
      }

      // Fetch additional profile data from respective table using user.id
      const user = data.user;
      console.log('Supabase Auth user logged in:', user);
      let profileData = null;
      let userLoginType = null;

      const { data: donorProfile, error: donorError } = await supabase
        .from('donors')
        .select('*')
        .eq('id', user.id)
        .single();

      if (donorError && donorError.code !== 'PGRST116') {
        console.error('Error fetching donor profile after auth login:', donorError);
        setErrorMessage('Error fetching user profile. Please try again.');
        await supabase.auth.signOut();
        return;
      }

      if (donorProfile) {
        profileData = donorProfile;
        userLoginType = 'donor';
      } else {
        const { data: hospitalProfile, error: hospitalError } = await supabase
          .from('hospitals')
          .select('*')
          .eq('id', user.id)
          .single();

        if (hospitalError && hospitalError.code !== 'PGRST116') {
          console.error('Error fetching hospital profile after auth login:', hospitalError);
          setErrorMessage('Error fetching user profile. Please try again.');
          await supabase.auth.signOut();
          return;
        }

        if (hospitalProfile) {
          profileData = hospitalProfile;
          userLoginType = 'hospital';
        }
      }

      if (!profileData) {
        setErrorMessage('User profile not found in custom tables. Please ensure you have completed registration.');
        await supabase.auth.signOut();
        return;
      }

      setCurrentUser(profileData);
      setLoginType(userLoginType);
      setView(userLoginType === 'donor' ? 'donor-dashboard' : 'hospital-dashboard');
      setLoginData({ email: '', password: '' });

    } catch (error) {
      setErrorMessage('An unexpected login error occurred: ' + error.message);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setView('login');
    setLoginType(null);
    setLoginData({ email: '', password: '' });
  };

  if (view === 'donor-dashboard') {
    return <DonorDashboard donor={currentUser} onLogout={handleLogout} hospitals={hospitals} />;
  }

  if (view === 'hospital-dashboard') {
    return <HospitalDashboard hospital={currentUser} onLogout={handleLogout} />;
  }

  const handleDonorChange = (e) => {
    setDonorFormData({
      ...donorFormData,
      [e.target.name]: e.target.value
    })
  }

  const handleHospitalChange = (e) => {
    setHospitalFormData({
      ...hospitalFormData,
      [e.target.name]: e.target.value
    })
  }

  const handleDonorSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage(null); // Clear previous errors
    if (donorFormData.donorPassword !== donorFormData.donorConfirmPassword) {
      setErrorMessage('Passwords do not match!');
      return
    }
    try {
      // Use Supabase auth.signUp to create user in auth.users table
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: donorFormData.donorEmail,
        password: donorFormData.donorPassword,
      });

      if (authError) {
        console.error('Supabase Auth SignUp Error:', authError);
        setErrorMessage('Error signing up: ' + authError.message);
        return;
      }

      const user = authData.user;
      if (!user) {
        setErrorMessage('User creation failed during sign up.');
        return;
      }

      const donorData = {
        id: user.id, // Link to Supabase auth.users ID
        name: donorFormData.donorName,
        blood_type: donorFormData.donorBloodType,
        age: donorFormData.donorAge,
        contact: donorFormData.donorContact,
        email: donorFormData.donorEmail,
        address: donorFormData.donorAddress,
        // password: hashedPassword, // No longer store hashed password in public.donors table
        created_at: new Date().toISOString()
      };
      console.log('Attempting to register donor profile with data:', donorData);

      const { error } = await supabase
        .from('donors')
        .insert([donorData])

      if (error) {
        console.error('Supabase donor profile insertion error:', error);
        // If profile insertion fails, consider deleting the auth user to prevent orphaned accounts
        await supabase.auth.admin.deleteUser(user.id);
        setErrorMessage('Error registering donor profile: ' + error.message);
        return;
      }

      console.log('Donor registered successfully and profile saved!');
      setShowSuccessModal(true)
      setDonorFormData({
        donorName: '',
        donorBloodType: '',
        donorAge: '',
        donorContact: '',
        donorEmail: '',
        donorAddress: '',
        donorPassword: '',
        donorConfirmPassword: ''
      })
    } catch (error) {
      setErrorMessage('Error registering donor: ' + error.message)
    }
  }

  const handleHospitalSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage(null); // Clear previous errors
    if (hospitalFormData.hospitalPassword !== hospitalFormData.hospitalConfirmPassword) {
      setErrorMessage('Passwords do not match!');
      return
    }
    try {
      // Use Supabase auth.signUp to create user in auth.users table
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: hospitalFormData.hospitalEmail,
        password: hospitalFormData.hospitalPassword,
      });

      if (authError) {
        console.error('Supabase Auth SignUp Error:', authError);
        setErrorMessage('Error signing up: ' + authError.message);
        return;
      }

      const user = authData.user;
      if (!user) {
        setErrorMessage('User creation failed during sign up.');
        return;
      }

      const hospitalData = {
        id: user.id, // Link to Supabase auth.users ID
        name: hospitalFormData.hospitalName,
        type: hospitalFormData.hospitalType,
        address: hospitalFormData.hospitalAddress,
        contact: hospitalFormData.hospitalContact,
        email: hospitalFormData.hospitalEmail,
        license: hospitalFormData.hospitalLicense,
        // password: hashedPassword, // No longer store hashed password in public.hospitals table
        created_at: new Date().toISOString()
      };
      console.log('Attempting to register hospital profile with data:', hospitalData);

      const { error } = await supabase
        .from('hospitals')
        .insert([hospitalData])

      if (error) {
        console.error('Supabase hospital profile insertion error:', error);
        // If profile insertion fails, consider deleting the auth user to prevent orphaned accounts
        await supabase.auth.admin.deleteUser(user.id);
        setErrorMessage('Error registering hospital profile: ' + error.message);
        return;
      }

      console.log('Hospital registered successfully and profile saved!');
      setShowSuccessModal(true);
      setHospitalFormData({
        hospitalName: '',
        hospitalType: '',
        hospitalAddress: '',
        hospitalContact: '',
        hospitalEmail: '',
        hospitalLicense: '',
        hospitalPassword: '',
        hospitalConfirmPassword: ''
      })
    } catch (error) {
      setErrorMessage('Error registering hospital: ' + error.message)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100">
    {errorMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative max-w-md w-full" role="alert">
            <strong className="font-bold">Error! </strong>
            <span className="block sm:inline">{errorMessage}</span>
            <span className="absolute top-0 bottom-0 right-0 px-4 py-3 cursor-pointer" onClick={() => setErrorMessage(null)}>
              <svg className="fill-current h-6 w-6 text-red-500" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
            </span>
          </div>
        </div>
      )}
    {showSuccessModal && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-lg max-w-md w-full text-center">
          <h3 className="text-2xl font-bold text-green-600 mb-4">Registration Successful!</h3>
          <p className="text-gray-600 mb-6">Your details have been successfully saved.</p>
          <button
            onClick={() => setShowSuccessModal(false)}
            className="bg-red-600 text-white px-6 py-2 rounded hover:bg-red-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    )}
        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
          {/* Hero Section with Stats */}
          {!currentUser ? (
            <div className="max-w-4xl mx-auto text-center py-16 sm:py-20">
              <h2 className="text-4xl font-extrabold text-gray-900 sm:text-5xl md:text-6xl tracking-tight mb-4">
                <span className="block">Lifesaver Community Hub</span>
                <span className="block text-red-600">Connect &bull; Donate &bull; Save Lives</span>
              </h2>
              <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-500 mb-8">
                Join our community of blood donors and help save lives. Every donation counts in making a difference.
              </p>

              {!loginType ? (
                <div className="flex flex-col sm:flex-row justify-center space-y-4 sm:space-y-0 sm:space-x-4">
                  <button
                    onClick={() => setLoginType('donor')}
                    className="w-full sm:w-auto bg-red-600 text-white px-8 py-3 rounded-full text-lg font-semibold shadow-lg hover:bg-red-700 transition-all duration-300 transform hover:scale-105"
                  >
                    Login as Donor
                  </button>
                  <button
                    onClick={() => setLoginType('hospital')}
                    className="w-full sm:w-auto bg-white text-red-600 border-2 border-red-600 px-8 py-3 rounded-full text-lg font-semibold shadow-lg hover:bg-red-50 hover:text-red-700 transition-all duration-300 transform hover:scale-105"
                  >
                    Login as Hospital
                  </button>
                </div>
              ) : (
                <form onSubmit={handleLogin} className="max-w-md mx-auto bg-white rounded-lg shadow-xl p-8 space-y-6">
                  <div>
                    <input
                      type="email"
                      placeholder="Enter your email"
                      value={loginData.email}
                      onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:ring-red-500 focus:border-red-500 transition-all duration-200"
                      required
                    />
                  </div>
                  <div>
                    <input
                      type="password"
                      placeholder="Enter your password"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:ring-red-500 focus:border-red-500 transition-all duration-200"
                      required
                    />
                  </div>
                  {errorMessage && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
                      <strong className="font-bold">Error! </strong>
                      <span className="block sm:inline">{errorMessage}</span>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
                    <button
                      type="submit"
                      className="flex-1 bg-red-600 text-white px-6 py-3 rounded-lg text-lg font-semibold shadow-md hover:bg-red-700 transition-colors duration-200"
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoginType(null)}
                      className="flex-1 bg-gray-300 text-gray-800 px-6 py-3 rounded-lg text-lg font-semibold shadow-md hover:bg-gray-400 transition-colors duration-200"
                    >
                      Back
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="text-center">
              <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl md:text-6xl">
                <span className="block">Lifesaver Community Hub</span>
                <span className="block text-red-600 mt-2">Connect &bull; Donate &bull; Save Lives</span>
              </h1>
              <p className="mt-3 max-w-md mx-auto text-base text-gray-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
                Join our community of blood donors and help save lives. Every donation counts in making a difference.
              </p>
            </div>
          )}

          {/* Stats */}
          <div className="mt-16 bg-white rounded-lg shadow-xl p-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Our Impact</h2>
            <dl className="grid grid-cols-1 gap-8 sm:grid-cols-3">
              <div className="flex flex-col items-center px-4 py-5 bg-red-50 rounded-lg overflow-hidden shadow-sm transition-transform duration-200 hover:scale-105">
                <dt className="text-lg font-medium text-red-800 truncate">Lives Saved</dt>
                <dd className="mt-1 text-5xl font-extrabold text-red-600">{stats.livesSaved}</dd>
              </div>
              <div className="flex flex-col items-center px-4 py-5 bg-blue-50 rounded-lg overflow-hidden shadow-sm transition-transform duration-200 hover:scale-105">
                <dt className="text-lg font-medium text-blue-800 truncate">Partner Hospitals</dt>
                <dd className="mt-1 text-5xl font-extrabold text-blue-600">{stats.partnerHospitals}</dd>
              </div>
              <div className="flex flex-col items-center px-4 py-5 bg-green-50 rounded-lg overflow-hidden shadow-sm transition-transform duration-200 hover:scale-105">
                <dt className="text-lg font-medium text-green-800 truncate">Active Donors</dt>
                <dd className="mt-1 text-5xl font-extrabold text-green-600">{stats.activeDonors}</dd>
              </div>
            </dl>
          </div>

          {/* Partner Hospitals */}
          <div className="mt-20">
            <h2 className="text-4xl font-extrabold text-gray-900 text-center mb-10">Our Partner Hospitals</h2>
            <p className="mt-2 text-xl text-gray-600 text-center mb-8">
              Find nearby hospitals accepting blood donations. Check real-time blood type requirements and donation status.
            </p>

            <div className="mt-6 grid gap-8 lg:grid-cols-2">
              {realHospitals.length > 0 ? (
                realHospitals.map((hospital) => {
                  // Determine hospital status based on blood inventory
                  const hasLowStock = hospital.hospital_blood_inventory?.some(inv => inv.units_available < 5);
                  const hasNoStock = hospital.hospital_blood_inventory?.some(inv => inv.units_available === 0);
                  
                  // Get accepting blood types (those with stock > 0)
                  const acceptingTypes = hospital.hospital_blood_inventory?.filter(inv => inv.units_available > 0).map(inv => inv.blood_type) || [];
                  
                  // Get urgent need blood types (those with stock = 0)
                  const urgentTypes = hospital.hospital_blood_inventory?.filter(inv => inv.units_available === 0).map(inv => inv.blood_type) || [];
                  
                  return (
                    <div key={hospital.id} className="bg-white shadow-xl rounded-lg p-8 transform transition-transform duration-300 hover:scale-105 border border-gray-200">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-2xl font-bold text-gray-900 mb-1">{hospital.name}</h3>
                          <p className="text-gray-600">{hospital.address}</p>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className={`px-4 py-1 text-sm font-semibold rounded-full ${
                            hasNoStock || hasLowStock
                              ? 'bg-red-100 text-red-800'
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {hasNoStock ? 'Urgent Need' : hasLowStock ? 'Low Stock' : 'Accepting Donations'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-6">
                        {acceptingTypes.length > 0 && (
                          <div className="flex items-center space-x-3 mb-2">
                            <span className="text-lg font-semibold text-gray-700">Accepting:</span>
                            {acceptingTypes.map((bloodType, idx) => (
                              <span key={idx} className="px-3 py-1 text-sm font-semibold bg-green-100 text-green-800 rounded-full">
                                {bloodType}
                              </span>
                            ))}
                          </div>
                        )}
                        {urgentTypes.length > 0 && (
                          <div className="flex items-center space-x-3 mt-2">
                            <span className="text-lg font-semibold text-gray-700">Urgent Need:</span>
                            {urgentTypes.map((bloodType, idx) => (
                              <span key={idx} className="px-3 py-1 text-sm font-semibold bg-red-100 text-red-800 rounded-full animate-pulse">
                                {bloodType}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-8">
                        <a
                          href={`tel:${hospital.contact}`}
                          className="w-full flex justify-center py-3 px-6 border border-transparent rounded-full shadow-lg text-lg font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
                        >
                          Contact Hospital
                        </a>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-2 text-center py-12">
                  <p className="text-gray-500 text-lg">No partner hospitals registered yet.</p>
                  <p className="text-gray-400 mt-2">Hospitals can register to join our network.</p>
                </div>
              )}
            </div>
          </div>

          {/* Emergency Alerts */}
          <div className="mt-20">
            <h2 className="text-4xl font-extrabold text-gray-900 text-center mb-10">Emergency Blood Alerts</h2>
            <p className="mt-2 text-xl text-gray-600 text-center mb-8">
              Time is critical in medical emergencies. View urgent blood requests and help save lives in your community.
            </p>

            <div className="mt-6 grid gap-8 lg:grid-cols-2">
              {realBloodRequests.length > 0 ? (
                realBloodRequests.map((request) => (
                  <div key={request.id} className="bg-white shadow-xl rounded-lg p-8 transform transition-transform duration-300 hover:scale-105 border border-gray-200">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-2xl font-bold text-gray-900 mb-1">{request.name}</h3>
                        <p className="text-gray-600">{request.hospitals?.name}, {request.hospitals?.address}</p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className={`px-4 py-1 text-sm font-semibold rounded-full ${
                          request.urgency === 'Immediate'
                            ? 'bg-red-100 text-red-800 animate-pulse'
                            : request.urgency === 'Urgent'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {request.urgency}
                        </span>
                        <span className="px-4 py-1 text-sm font-semibold bg-green-100 text-green-800 rounded-full">
                          {request.status}
                        </span>
                      </div>
                    </div>
                    
                    <div className="mt-6 grid grid-cols-2 gap-4 text-lg">
                      <div>
                        <p className="text-gray-500">Blood Type</p>
                        <p className="font-bold text-red-600">{request.blood_type}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Posted</p>
                        <p className="font-bold">{new Date(request.created_at).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Units Needed</p>
                        <p className="font-bold">{request.units} Units</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Reason</p>
                        <p className="font-bold">{request.reason}</p>
                      </div>
                    </div>

                    <div className="mt-8">
                      <a
                        href={`tel:${request.contact}`}
                        className="w-full flex justify-center py-3 px-6 border border-transparent rounded-full shadow-lg text-lg font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
                      >
                        Contact
                      </a>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center py-12">
                  <p className="text-gray-500 text-lg">No active blood requests at the moment.</p>
                  <p className="text-gray-400 mt-2">Check back later for urgent blood needs.</p>
                </div>
              )}
            </div>
          </div>

          {/* Blood Group Compatibility Guide */}
          <div className="mt-20">
            <h2 className="text-4xl font-extrabold text-gray-900 text-center mb-10">Blood Group Compatibility Guide</h2>
            <p className="mt-2 text-xl text-gray-600 text-center mb-8">
              Understanding blood compatibility helps save lives. Learn who can donate to whom and bust common myths.
            </p>

            {/* Blood Type Compatibility Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
              {/* O- */}
              <div className="bg-white shadow-xl rounded-lg p-6 border border-gray-200">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-red-500 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">O-</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">O-</h3>
                  <p className="text-gray-600 text-sm">Universal Donor</p>
                  <span className="inline-block bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-semibold mt-2">Rare</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Donate To:</p>
                    <p className="text-xs text-gray-600">O-, O+, A-, A+, B-, B+, AB-, AB+</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Receive From:</p>
                    <p className="text-xs text-gray-600">O-</p>
                  </div>
                </div>
              </div>

              {/* O+ */}
              <div className="bg-white shadow-xl rounded-lg p-6 border border-gray-200">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-red-500 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">O+</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">O+</h3>
                  <p className="text-gray-600 text-sm">Universal Red Cell Donor</p>
                  <span className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold mt-2">Common</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Donate To:</p>
                    <p className="text-xs text-gray-600">O+, A+, B+, AB+</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Receive From:</p>
                    <p className="text-xs text-gray-600">O-, O+</p>
                  </div>
                </div>
              </div>

              {/* A- */}
              <div className="bg-white shadow-xl rounded-lg p-6 border border-gray-200">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">A-</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">A-</h3>
                  <p className="text-gray-600 text-sm">Type A Negative</p>
                  <span className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-semibold mt-2">Uncommon</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Donate To:</p>
                    <p className="text-xs text-gray-600">A-, A+, AB-, AB+</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Receive From:</p>
                    <p className="text-xs text-gray-600">O-, A-</p>
                  </div>
                </div>
              </div>

              {/* A+ */}
              <div className="bg-white shadow-xl rounded-lg p-6 border border-gray-200">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">A+</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">A+</h3>
                  <p className="text-gray-600 text-sm">Type A Positive</p>
                  <span className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold mt-2">Common</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Donate To:</p>
                    <p className="text-xs text-gray-600">A+, AB+</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Receive From:</p>
                    <p className="text-xs text-gray-600">O-, O+, A-, A+</p>
                  </div>
                </div>
              </div>

              {/* B- */}
              <div className="bg-white shadow-xl rounded-lg p-6 border border-gray-200">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">B-</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">B-</h3>
                  <p className="text-gray-600 text-sm">Type B Negative</p>
                  <span className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-semibold mt-2">Uncommon</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Donate To:</p>
                    <p className="text-xs text-gray-600">B-, B+, AB-, AB+</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Receive From:</p>
                    <p className="text-xs text-gray-600">O-, B-</p>
                  </div>
                </div>
              </div>

              {/* B+ */}
              <div className="bg-white shadow-xl rounded-lg p-6 border border-gray-200">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">B+</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">B+</h3>
                  <p className="text-gray-600 text-sm">Type B Positive</p>
                  <span className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-semibold mt-2">Common</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Donate To:</p>
                    <p className="text-xs text-gray-600">B+, AB+</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Receive From:</p>
                    <p className="text-xs text-gray-600">O-, O+, B-, B+</p>
                  </div>
                </div>
              </div>

              {/* AB- */}
              <div className="bg-white shadow-xl rounded-lg p-6 border border-gray-200">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">AB-</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">AB-</h3>
                  <p className="text-gray-600 text-sm">Type AB Negative</p>
                  <span className="inline-block bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-semibold mt-2">Rare</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Donate To:</p>
                    <p className="text-xs text-gray-600">AB-, AB+</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Receive From:</p>
                    <p className="text-xs text-gray-600">O-, A-, B-, AB-</p>
                  </div>
                </div>
              </div>

              {/* AB+ */}
              <div className="bg-white shadow-xl rounded-lg p-6 border border-gray-200">
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full mx-auto mb-2 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">AB+</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">AB+</h3>
                  <p className="text-gray-600 text-sm">Universal Recipient</p>
                  <span className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-semibold mt-2">Uncommon</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Donate To:</p>
                    <p className="text-xs text-gray-600">AB+</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Can Receive From:</p>
                    <p className="text-xs text-gray-600">O-, O+, A-, A+, B-, B+, AB-, AB+</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Compatibility Matrix */}
            <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200 mb-16">
              <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Quick Compatibility Matrix</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="p-2 border bg-gray-50 font-semibold">Donor → Recipient</th>
                      <th className="p-2 border bg-gray-50 font-semibold">O-</th>
                      <th className="p-2 border bg-gray-50 font-semibold">O+</th>
                      <th className="p-2 border bg-gray-50 font-semibold">A-</th>
                      <th className="p-2 border bg-gray-50 font-semibold">A+</th>
                      <th className="p-2 border bg-gray-50 font-semibold">B-</th>
                      <th className="p-2 border bg-gray-50 font-semibold">B+</th>
                      <th className="p-2 border bg-gray-50 font-semibold">AB-</th>
                      <th className="p-2 border bg-gray-50 font-semibold">AB+</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2 border bg-gray-50 font-semibold">O-</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                    </tr>
                    <tr>
                      <td className="p-2 border bg-gray-50 font-semibold">O+</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                    </tr>
                    <tr>
                      <td className="p-2 border bg-gray-50 font-semibold">A-</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                    </tr>
                    <tr>
                      <td className="p-2 border bg-gray-50 font-semibold">A+</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                    </tr>
                    <tr>
                      <td className="p-2 border bg-gray-50 font-semibold">B-</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                    </tr>
                    <tr>
                      <td className="p-2 border bg-gray-50 font-semibold">B+</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                    </tr>
                    <tr>
                      <td className="p-2 border bg-gray-50 font-semibold">AB-</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                    </tr>
                    <tr>
                      <td className="p-2 border bg-gray-50 font-semibold">AB+</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-red-600 font-bold">✗</td>
                      <td className="p-2 border text-center text-green-600 font-bold">✓</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Myths vs Facts */}
            <div className="bg-white shadow-xl rounded-lg p-8 border border-gray-200 mb-16">
              <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Myths vs Facts</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="flex items-start space-x-3 mb-3">
                    <span className="text-red-500 text-xl">✗</span>
                    <div>
                      <p className="font-semibold text-gray-900">Myth:</p>
                      <p className="text-gray-700">Blood donation makes you weak</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="text-green-500 text-xl">✓</span>
                    <div>
                      <p className="font-semibold text-gray-900">FACT:</p>
                      <p className="text-gray-700">Your body replaces the donated blood within 24-48 hours</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="flex items-start space-x-3 mb-3">
                    <span className="text-red-500 text-xl">✗</span>
                    <div>
                      <p className="font-semibold text-gray-900">Myth:</p>
                      <p className="text-gray-700">You can get infected from donating blood</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="text-green-500 text-xl">✓</span>
                    <div>
                      <p className="font-semibold text-gray-900">FACT:</p>
                      <p className="text-gray-700">All equipment is sterile and single-use, making it 100% safe</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="flex items-start space-x-3 mb-3">
                    <span className="text-red-500 text-xl">✗</span>
                    <div>
                      <p className="font-semibold text-gray-900">Myth:</p>
                      <p className="text-gray-700">You need to be very heavy to donate</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="text-green-500 text-xl">✓</span>
                    <div>
                      <p className="font-semibold text-gray-900">FACT:</p>
                      <p className="text-gray-700">Anyone above 45kg (99 lbs) and in good health can donate</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="flex items-start space-x-3 mb-3">
                    <span className="text-red-500 text-xl">✗</span>
                    <div>
                      <p className="font-semibold text-gray-900">Myth:</p>
                      <p className="text-gray-700">You can only donate once a year</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="text-green-500 text-xl">✓</span>
                    <div>
                      <p className="font-semibold text-gray-900">FACT:</p>
                      <p className="text-gray-700">You can safely donate every 3-4 months</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>



        {/* Donor Registration Form */}
          <div className="mt-20">
            <h2 className="text-4xl font-extrabold text-gray-900 text-center mb-10">Become a Donor</h2>
            <p className="mt-2 text-xl text-gray-600 text-center mb-8">
              Register as a blood donor and help save lives in your community. Your contribution matters.
            </p>

            <div className="mt-6 max-w-3xl mx-auto bg-white shadow-xl rounded-lg p-8 border border-gray-200">
              <form onSubmit={handleDonorSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="donorName" className="block text-base font-medium text-gray-700">Full Name</label>
                    <input
                      type="text"
                      name="donorName"
                      id="donorName"
                      value={donorFormData.donorName}
                      onChange={handleDonorChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="donorBloodType" className="block text-base font-medium text-gray-700">Blood Type</label>
                    <select
                      name="donorBloodType"
                      id="donorBloodType"
                      value={donorFormData.donorBloodType}
                      onChange={handleDonorChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    >
                      <option value="">Select blood type</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="donorAge" className="block text-base font-medium text-gray-700">Age</label>
                    <input
                      type="number"
                      name="donorAge"
                      id="donorAge"
                      min="18"
                      max="65"
                      value={donorFormData.donorAge}
                      onChange={handleDonorChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="donorContact" className="block text-base font-medium text-gray-700">Contact Number</label>
                    <input
                      type="tel"
                      name="donorContact"
                      id="donorContact"
                      value={donorFormData.donorContact}
                      onChange={handleDonorChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="donorEmail" className="block text-base font-medium text-gray-700">Email</label>
                    <input
                      type="email"
                      name="donorEmail"
                      id="donorEmail"
                      value={donorFormData.donorEmail}
                      onChange={handleDonorChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="donorAddress" className="block text-base font-medium text-gray-700">Address</label>
                    <input
                      type="text"
                      name="donorAddress"
                      id="donorAddress"
                      value={donorFormData.donorAddress}
                      onChange={handleDonorChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="donorPassword" className="block text-base font-medium text-gray-700">Password</label>
                    <input
                      type="password"
                      name="donorPassword"
                      id="donorPassword"
                      value={donorFormData.donorPassword}
                      onChange={handleDonorChange}
                      required
                      minLength="6"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="donorConfirmPassword" className="block text-base font-medium text-gray-700">Confirm Password</label>
                    <input
                      type="password"
                      name="donorConfirmPassword"
                      id="donorConfirmPassword"
                      value={donorFormData.donorConfirmPassword}
                      onChange={handleDonorChange}
                      required
                      minLength="6"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="submit"
                    className="w-full flex justify-center py-3 px-6 border border-transparent rounded-full shadow-lg text-lg font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
                  >
                    Register as Donor
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Hospital Registration Form */}
          <div className="mt-20 mb-20">
            <h2 className="text-4xl font-extrabold text-gray-900 text-center mb-10">Register Your Hospital</h2>
            <p className="mt-2 text-xl text-gray-600 text-center mb-8">
              Join our network of partner hospitals to better manage blood donations and requests.
            </p>

            <div className="mt-6 max-w-3xl mx-auto bg-white shadow-xl rounded-lg p-8 border border-gray-200">
              <form onSubmit={handleHospitalSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="hospitalName" className="block text-base font-medium text-gray-700">Hospital Name</label>
                    <input
                      type="text"
                      name="hospitalName"
                      id="hospitalName"
                      value={hospitalFormData.hospitalName}
                      onChange={handleHospitalChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="hospitalType" className="block text-base font-medium text-gray-700">Hospital Type</label>
                    <select
                      name="hospitalType"
                      id="hospitalType"
                      value={hospitalFormData.hospitalType}
                      onChange={handleHospitalChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    >
                      <option value="">Select type</option>
                      <option value="Government">Government</option>
                      <option value="Private">Private</option>
                      <option value="NGO">NGO</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="hospitalAddress" className="block text-base font-medium text-gray-700">Address</label>
                    <input
                      type="text"
                      name="hospitalAddress"
                      id="hospitalAddress"
                      value={hospitalFormData.hospitalAddress}
                      onChange={handleHospitalChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="hospitalContact" className="block text-base font-medium text-gray-700">Contact Number</label>
                    <input
                      type="tel"
                      name="hospitalContact"
                      id="hospitalContact"
                      value={hospitalFormData.hospitalContact}
                      onChange={handleHospitalChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="hospitalEmail" className="block text-base font-medium text-gray-700">Email</label>
                    <input
                      type="email"
                      name="hospitalEmail"
                      id="hospitalEmail"
                      value={hospitalFormData.hospitalEmail}
                      onChange={handleHospitalChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="hospitalLicense" className="block text-base font-medium text-gray-700">License Number</label>
                    <input
                      type="text"
                      name="hospitalLicense"
                      id="hospitalLicense"
                      value={hospitalFormData.hospitalLicense}
                      onChange={handleHospitalChange}
                      required
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="hospitalPassword" className="block text-base font-medium text-gray-700">Password</label>
                    <input
                      type="password"
                      name="hospitalPassword"
                      id="hospitalPassword"
                      value={hospitalFormData.hospitalPassword}
                      onChange={handleHospitalChange}
                      required
                      minLength="6"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>

                  <div>
                    <label htmlFor="hospitalConfirmPassword" className="block text-base font-medium text-gray-700">Confirm Password</label>
                    <input
                      type="password"
                      name="hospitalConfirmPassword"
                      id="hospitalConfirmPassword"
                      value={hospitalFormData.hospitalConfirmPassword}
                      onChange={handleHospitalChange}
                      required
                      minLength="6"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-base p-3"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="submit"
                    className="w-full flex justify-center py-3 px-6 border border-transparent rounded-full shadow-lg text-lg font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
                  >
                    Register Hospital
                  </button>
                </div>
              </form>
            </div>
          </div>
      </div>
    </div>
  )
}

export default App
