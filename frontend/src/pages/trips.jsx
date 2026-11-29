// Code below created with AI assistance from chatGPT.
// Transcript: https://oregonstateuniversity-my.sharepoint.com/:w:/g/personal/harrisr6_oregonstate_edu/IQBeWruOGYKtRJCqR3wQY04OAQb-4zGosjXMuJZV76Xwpms?e=cQa044 

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './trips.css';

function Trips() {
  const navigate = useNavigate();
  // Stores the new trip name, search input, and list of saved trips.
  const [tripName, setTripName] = useState('');
  const [searchName, setSearchName] = useState('');
  const [trips, setTrips] = useState([]);
  const [tripToDelete, setTripToDelete] = useState(null);

  // Edit trips
  const [editingTripId, setEditingTripId] = useState(null);
  const [editedTripName, setEditedTripName] = useState('');

  // Filters trips by name using the search input.
  const filteredTrips = trips.filter((trip) =>
  trip.trip_name.toLowerCase().includes(searchName.trim().toLowerCase())
);

  // Retrieves saved trips from the backend and updates the displayed list.

async function fetchTrips() {
  try {
    const response = await fetch('/api/trips', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to retrieve trips');
    }

    const data = await response.json();
    setTrips(data);
  } catch (error) {
    console.error('Error fetching trips:', error);
  }
}


  // Loads saved trips when the component first appears on the page.
  useEffect(() => {
    fetchTrips();
  }, []);

  // Validates the trip name, sends it to the backend, and refreshes the list.

async function handleSubmit(event) {
  event.preventDefault();

  if (!tripName.trim()) {
    alert('Please enter a valid trip name.');
    return;
  }

  try {
    const response = await fetch('/api/trips', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({
        trip_name: tripName.trim(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create trip.');
    }

    await fetchTrips();
    setTripName('');
  } catch (error) {
    console.error('Error creating trip:', error);
    alert('Could not create trip. Please try again.');
  }
}


// Delete a trip
async function deleteTrip(tripId) {
  try {
    const response = await fetch(`/api/trips/${tripId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to delete trip');
    }

    // Remove the deleted trip from the displayed list
    setTrips((previousTrips) =>
      previousTrips.filter((trip) => trip.trip_id !== tripId)
    );
  } catch (error) {
    console.error('Error deleting trip:', error);
  }
}


  // Remove an experience from a trip
  async function removeExperience(tripId, experienceId) {
    try {
      const response = await fetch(
        `/api/trips/${tripId}/experiences/${experienceId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove experience.');
      }

      // Refresh trips to update the displayed experiences
      await fetchTrips();
    } catch (error) {
      console.error('Error removing experience:', error);
      alert('Unable to remove experience. Please try again.');
    }
  }



      // Start editing a trip name
    function handleEdit(trip) {
      setEditingTripId(trip.trip_id);
      setEditedTripName(trip.trip_name);
    }

    // Save the updated trip name

async function saveTripName(tripId) {
  if (!editedTripName.trim()) {
    alert('Please enter a valid trip name.');
    return;
  }

  try {
    const response = await fetch(`/api/trips/${tripId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({
        trip_name: editedTripName.trim(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to update trip.');
    }

    // Update the displayed trip name
    setTrips((previousTrips) =>
      previousTrips.map((trip) =>
        trip.trip_id === tripId
          ? { ...trip, trip_name: data.trip_name }
          : trip
      )
    );

    setEditingTripId(null);
    setEditedTripName('');
  } catch (error) {
    console.error('Error updating trip:', error);
    alert('Unable to update trip.');
  }
}


    // Cancel editing
    function cancelEdit() {
      setEditingTripId(null);
      setEditedTripName('');
    }

  return (
    <div className="trips-container">
      {/* Page heading and description */}
      <h2>My Trip Management</h2>
      <p>Create a new trip or browse your saved trips</p>



      {/* Form for creating a new trip */}
      <form onSubmit={handleSubmit}>
        <label htmlFor="tripName">Create Trip: </label>

        <input
          id="tripName"
          type="text"
          value={tripName}
          onChange={(event) => setTripName(event.target.value)}
          placeholder="Enter a trip name"
          required
        />

        <button type="submit">Create New Trip</button>
      </form>

            {/* Search form for filtering trips by name */}
      <form onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="searchName">Filter by Trip Name: </label>

        <input
          id="searchName"
          type="text"
          value={searchName}
          onChange={(event) => setSearchName(event.target.value)}
          placeholder="Enter a trip name"
        />

        <button className="clear-button" type="button" onClick={() => setSearchName('')}>
          Clear Filter
        </button>
      </form>

        {/* Displays filtered trips or a message if no trips exist */}
        <h3>My Saved Trips</h3>

        {trips.length === 0 ? (
          <p>No trips created yet.</p>
        ) : filteredTrips.length === 0 ? (
          <p>No trips match your search.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Trip Name</th>
                <th>Creation Date</th>
                <th>Linked Experiences</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrips.map((trip) => (
                <tr key={trip.trip_id}>
                  <td>
                    {editingTripId === trip.trip_id ? (
                      <input
                        type="text"
                        value={editedTripName}
                        onChange={(event) => setEditedTripName(event.target.value)}
                      />
                    ) : (
                      trip.trip_name
                    )}
                  </td>
                  <td>
                    {new Date(trip.created_time).toLocaleDateString("en-US", {
                      month: "2-digit",
                      day: "2-digit",
                      year: "numeric",
                    })}
                  </td>
<td>
  {trip.experiences && trip.experiences.length > 0 ? (
    <ul>
      {trip.experiences.map((experience) => (
        <li key={experience.experience_id}>
          <Link to={`/experiences/${experience.experience_id}`}>
            {experience.title}
          </Link>

          <button
            type="button"
            className="remove-experience-button"
            onClick={() =>
              removeExperience(trip.trip_id, experience.experience_id)
            }
            aria-label={`Remove ${experience.title} from ${trip.trip_name}`}
            title="Remove experience from trip"
          >
            −
          </button>
        </li>
      ))}
    </ul>
  ) : (
    <span>No experiences added yet.</span>
  )}

  <Link className="add-experience-link" to="/experiences">
    Search for an experience to add →
  </Link>
</td>
                  <td>
                    {editingTripId === trip.trip_id ? (
                      <>
                        <button className="save-button" onClick={() => saveTripName(trip.trip_id)}>
                          Save
                        </button>
                        <button className="cancel-button" onClick={cancelEdit}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="edit-button" onClick={() => handleEdit(trip)}>
                          Edit
                        </button>
                        <button
                          className="delete-button"
                          onClick={() => setTripToDelete(trip)}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tripToDelete && (
  <div className="modal-overlay">
    <div className="delete-modal">
      <h3>Delete Trip?</h3>

      <p>
        Are you sure you want to delete
        <strong> {tripToDelete.trip_name}</strong>?
        This action cannot be undone.
      </p>

      <div className="modal-actions">
        <button
          className="cancel-button"
          onClick={() => setTripToDelete(null)}
        >
          Cancel
        </button>

        <button
          className="delete-button"
          onClick={async () => {
            await deleteTrip(tripToDelete.trip_id);
            setTripToDelete(null);
          }}
        >
          Delete Trip
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );



  
}


export default Trips;
