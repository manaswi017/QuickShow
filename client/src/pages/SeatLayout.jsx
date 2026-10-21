import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useContext, useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import toast from 'react-hot-toast';

const SeatLayout = () => {
  const { id, date } = useParams(); // id = movieId, date = selected date
  const location = useLocation();
  const navigate = useNavigate();
  const { axios, getToken, user } = useAppContext();
  
  // Get data from navigation state
  const { movieTitle, moviePoster, showId, showTime, showPrice } = location.state || {};
  
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [loading, setLoading] = useState(true);

  // Redirect if no state data
  useEffect(() => {
    if (!showId || !movieTitle) {
      toast.error('Please select a show time');
      navigate(`/movies/${id}`);
    }
  }, [showId, movieTitle, id, navigate]);

  // Fetch occupied seats
  useEffect(() => {
    const fetchOccupiedSeats = async () => {
      if (!showId) return;
      
      try {
        const { data } = await axios.get(`/api/booking/seats/${showId}`);
        
        if (data.success) {
          setOccupiedSeats(data.occupiedSeats || []);
        } else {
          toast.error('Failed to load seat data');
        }
      } catch (error) {
        console.error('Error fetching occupied seats:', error);
        toast.error('Failed to load seat data');
      } finally {
        setLoading(false);
      }
    };

    fetchOccupiedSeats();
  }, [showId, axios]);

  // Handle seat selection
  const handleSeatClick = (seatId) => {
    if (occupiedSeats.includes(seatId)) {
      toast.error('This seat is already booked');
      return;
    }

    setSelectedSeats(prev => {
      if (prev.includes(seatId)) {
        return prev.filter(seat => seat !== seatId);
      } else {
        return [...prev, seatId];
      }
    });
  };

  // Generate seat layout
  const generateSeats = () => {
    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const seatsPerRow = 12;

    return rows.map(row => (
      <div key={row} className="flex gap-2 mb-2 justify-center">
        <span className="w-8 text-center font-bold text-gray-400">{row}</span>
        {[...Array(seatsPerRow)].map((_, index) => {
          const seatNumber = index + 1;
          const seatId = `${row}${seatNumber}`;
          const isOccupied = occupiedSeats.includes(seatId);
          const isSelected = selectedSeats.includes(seatId);

          return (
            <button
              key={seatId}
              onClick={() => handleSeatClick(seatId)}
              disabled={isOccupied}
              className={`w-8 h-8 rounded-t-lg border-2 transition-all text-xs font-semibold ${
                isOccupied
                  ? 'bg-gray-600 cursor-not-allowed border-gray-700 text-gray-400'
                  : isSelected
                  ? 'bg-primary border-primary text-white scale-110'
                  : 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-300'
              }`}
            >
              {seatNumber}
            </button>
          );
        })}
      </div>
    ));
  };

  // Handle booking
  const handleBooking = async () => {
    if (selectedSeats.length === 0) {
      toast.error('Please select at least one seat');
      return;
    }

    if (!user) {
      toast.error('Please login to continue');
      return;
    }

    try {
      const token = await getToken();
      const { data } = await axios.post(
        '/api/booking/create',
        {
          showId,
          selectedSeats,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (data.success) {
        toast.success('Redirecting to payment...');
        // Redirect to payment
        window.location.href = data.url;
      } else {
        toast.error(data.message || 'Booking failed');
      }
    } catch (error) {
      console.error('Booking error:', error);
      toast.error('Failed to create booking');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl text-white">Loading seats...</div>
      </div>
    );
  }

  if (!showId || !movieTitle) {
    return null; // Will redirect via useEffect
  }

  const totalPrice = selectedSeats.length * (showPrice || 0);

  return (
    <div className="min-h-screen bg-black-900 text-white pb-32 my-20">
      <div className="container mx-auto px-4 py-8">
        {/* Movie Info Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold mb-2">{movieTitle}</h1>
          <div className="flex items-center justify-center gap-4 text-gray-400">
            <span>{new Date(date).toLocaleDateString('en-US', { 
              weekday: 'short', 
              month: 'short', 
              day: 'numeric' 
            })}</span>
            <span>•</span>
            <span>{showTime}</span>
            <span>•</span>
            <span>${showPrice} per seat</span>
          </div>
        </div>

        {/* Screen */}
        <div className="mb-12">
          <div className="w-full max-w-3xl mx-auto">
            <div className="h-1 bg-gradient-to-b from-gray-400 to-transparent rounded-t-full mb-4"></div>
            <p className="text-center text-gray-500 text-sm uppercase tracking-widest">Screen</p>
          </div>
        </div>

        {/* Seat Layout */}
        <div className="mb-12">
          <div className="max-w-4xl mx-auto">
            {generateSeats()}
          </div>
        </div>

        {/* Legend */}
        <div className="flex justify-center gap-8 mb-8 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gray-800 border-2 border-gray-700 rounded"></div>
            <span className="text-sm">Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-primary border-2 border-primary rounded"></div>
            <span className="text-sm">Selected</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gray-600 border-2 border-gray-700 rounded"></div>
            <span className="text-sm">Occupied</span>
          </div>
        </div>

        {/* Booking Summary - Fixed Bottom */}
        <div className="fixed bottom-0 left-0 right-0 bg-gray-800 border-t-2 border-gray-700 p-4 shadow-lg z-50">
          <div className="container mx-auto flex justify-between items-center max-w-6xl">
            <div>
              <p className="text-sm text-gray-400">
                Selected Seats: {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None'}
              </p>
              <p className="text-2xl font-bold text-primary">${totalPrice.toFixed(2)}</p>
            </div>
            <button
              onClick={handleBooking}
              disabled={selectedSeats.length === 0}
              className="bg-primary text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-dull disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors text-lg"
            >
              Pay ${totalPrice.toFixed(2)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatLayout;