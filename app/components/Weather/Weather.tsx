'use client';
import React, { useState, useEffect } from 'react';

const Weather = () => {
  const [weatherData, setWeatherData] = useState(null);
  const [city, setCity] = useState('Singapore'); // Default city
  const [errorMessage, setErrorMessage] = useState(''); // User-friendly error message

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=3d86add0816188bca880c327ff72094d`
        );

        if (response.ok) {
          const data = await response.json();
          setWeatherData(data);
          setErrorMessage(''); // Clear error message if successful
        } else {
          setErrorMessage(`Error: Failed to fetch weather data (Status: ${response.status}).`); // Informative error message
        }
      } catch (error) {
        console.error('Error fetching weather data:', error);
        setErrorMessage('An unexpected error occurred. Please try again later.'); // User-friendly error message
      }
    };

    fetchWeather(); // Fetch weather on component mount and city change
  }, [city]); // Dependency array for useEffect - triggers on city change

  const handleChange = (e) => {
    setCity(e.target.value);
    setErrorMessage(''); // Clear error message when user starts typing
  };

  return (
      <div className="stat shadow bg-base-100 flex flex-wrap flex-col">
        <h1 className="font-bold text-2xl text-black">Weather</h1>
        {weatherData && (
          <div className="stat flex-auto">
            <div className="stat-title flex-auto">{weatherData.name}</div>
            <div className="stat-value font-light flex-auto">
              Temperature: {(weatherData.main.temp - 273).toFixed(1)}°C
            </div>
            {/* <div className="stat-desc absolute-bottom">{weatherData.weather[0].description}</div> */}
          </div>
        )}

        <input
          type="text"
          placeholder="Enter city name" // Updated placeholder
          className="input input-bordered w-full max-w-xs flex-auto"
          value={city}
          onChange={handleChange}
        />

        {errorMessage && (
          <div className="stat-error text-bg mt-2 flex-auto">
            {errorMessage}
          </div>
        )}
      </div>

  );
};

export default Weather;